import { useCallback, useEffect, useRef, useState } from 'react';
import { bellPlayer } from '../audio/bellChime';

export type TimerPhase = 'idle' | 'running' | 'paused' | 'ringing';

const INTERVAL_STORAGE_KEY = 'eyerest_interval_minutes';
const DAILY_COUNT_STORAGE_KEY = 'eyerest_daily_count';
const RING_DURATION_MS = 60_000;
const CHIME_REPEAT_MS = 3_000;

function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadSavedInterval(): number {
  try {
    const raw = localStorage.getItem(INTERVAL_STORAGE_KEY);
    if (!raw) return 20;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
      return Math.round(parsed);
    }
  } catch {
    // Ignore storage issues
  }
  return 20;
}

function loadTodayCount(): number {
  try {
    const raw = localStorage.getItem(DAILY_COUNT_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date === getLocalDateKey() && typeof parsed.count === 'number') {
      return Math.max(0, Math.floor(parsed.count));
    }
  } catch {
    // Ignore storage issues
  }
  return 0;
}

function saveTodayCount(count: number): void {
  try {
    localStorage.setItem(
      DAILY_COUNT_STORAGE_KEY,
      JSON.stringify({ date: getLocalDateKey(), count }),
    );
  } catch {
    // Ignore storage issues
  }
}

export interface EyeRestTimerState {
  phase: TimerPhase;
  intervalMinutes: number;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  todayCount: number;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  changeInterval: (minutes: number) => void;
  previewChime: () => void;
}

export function useEyeRestTimer(): EyeRestTimerState {
  const [intervalMinutes, setIntervalMinutes] = useState<number>(() => loadSavedInterval());
  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() => loadSavedInterval() * 60);
  const [todayCount, setTodayCount] = useState<number>(() => loadTodayCount());

  // Mutable refs for accurate background Web Worker clock evaluation
  const phaseRef = useRef<TimerPhase>('idle');
  const intervalRef = useRef<number>(intervalMinutes);
  const targetEndMsRef = useRef<number>(0);
  const pausedRemainingMsRef = useRef<number>(intervalMinutes * 60_000);
  const ringStartMsRef = useRef<number>(0);
  const lastChimeStepRef = useRef<number>(-1);
  const todayDateRef = useRef<string>(getLocalDateKey());
  const todayCountRef = useRef<number>(todayCount);

  phaseRef.current = phase;
  intervalRef.current = intervalMinutes;
  todayCountRef.current = todayCount;

  const incrementTodayCount = useCallback(() => {
    const currentDate = getLocalDateKey();
    const base = todayDateRef.current === currentDate ? todayCountRef.current : 0;
    todayDateRef.current = currentDate;
    const next = base + 1;
    todayCountRef.current = next;
    setTodayCount(next);
    saveTodayCount(next);
  }, []);

  const enterRingingPhase = useCallback(
    (startMs: number) => {
      phaseRef.current = 'ringing';
      ringStartMsRef.current = startMs;
      targetEndMsRef.current = startMs + RING_DURATION_MS;
      lastChimeStepRef.current = 0;

      setPhase('ringing');
      setRemainingSeconds(Math.ceil(RING_DURATION_MS / 1000));
      incrementTodayCount();

      bellPlayer.unlock();
      bellPlayer.startKeepAlive();
      bellPlayer.playMelodyOnce();
    },
    [incrementTodayCount],
  );

  const tick = useCallback(() => {
    // Keep daily count accurate across midnight
    const currentDate = getLocalDateKey();
    if (todayDateRef.current !== currentDate) {
      todayDateRef.current = currentDate;
      todayCountRef.current = 0;
      setTodayCount(0);
      saveTodayCount(0);
    }

    const now = Date.now();
    const currentPhase = phaseRef.current;

    if (currentPhase === 'running') {
      const remainingMs = targetEndMsRef.current - now;
      if (remainingMs <= 0) {
        // Countdown finished -> ring for 1 full minute
        enterRingingPhase(now);
      } else {
        setRemainingSeconds(Math.ceil(remainingMs / 1000));
      }
      return;
    }

    if (currentPhase === 'ringing') {
      const elapsedRingMs = now - ringStartMsRef.current;
      const remainingMs = targetEndMsRef.current - now;

      if (remainingMs <= 0 || elapsedRingMs >= RING_DURATION_MS) {
        // 1-minute ring finished -> stop ringing automatically & restart countdown
        const nextIntervalMs = intervalRef.current * 60_000;
        phaseRef.current = 'running';
        targetEndMsRef.current = now + nextIntervalMs;
        lastChimeStepRef.current = -1;

        setPhase('running');
        setRemainingSeconds(intervalRef.current * 60);
        return;
      }

      // Repeat melody every 3 seconds (step 0..19 within 0..57s)
      const step = Math.floor(elapsedRingMs / CHIME_REPEAT_MS);
      if (step > lastChimeStepRef.current && elapsedRingMs < RING_DURATION_MS - 500) {
        lastChimeStepRef.current = step;
        bellPlayer.playMelodyOnce();
      }

      setRemainingSeconds(Math.ceil(remainingMs / 1000));
    }
  }, [enterRingingPhase]);

  // Background-safe Web Worker ticker (immune to heavy main-thread tab throttling)
  useEffect(() => {
    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    let fallbackInterval: number | null = null;

    if (typeof Worker !== 'undefined') {
      try {
        const workerCode = `
          let id = null;
          self.onmessage = function(e) {
            if (e.data === 'start') {
              if (id !== null) clearInterval(id);
              id = setInterval(function() { self.postMessage('tick'); }, 250);
            } else if (e.data === 'stop') {
              if (id !== null) clearInterval(id);
              id = null;
            }
          };
        `;
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        workerUrl = URL.createObjectURL(blob);
        worker = new Worker(workerUrl);
        worker.onmessage = () => tick();
        worker.postMessage('start');
      } catch {
        worker = null;
      }
    }

    if (!worker) {
      fallbackInterval = window.setInterval(tick, 250);
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (worker) {
        worker.postMessage('stop');
        worker.terminate();
      }
      if (workerUrl) {
        URL.revokeObjectURL(workerUrl);
      }
      if (fallbackInterval !== null) {
        clearInterval(fallbackInterval);
      }
      bellPlayer.stopKeepAlive();
    };
  }, [tick]);

  const start = useCallback(() => {
    bellPlayer.unlock();
    bellPlayer.startKeepAlive();
    const durationMs = intervalRef.current * 60_000;
    phaseRef.current = 'running';
    targetEndMsRef.current = Date.now() + durationMs;
    setPhase('running');
    setRemainingSeconds(intervalRef.current * 60);
  }, []);

  const pause = useCallback(() => {
    const currentPhase = phaseRef.current;
    if (currentPhase === 'running') {
      const rem = Math.max(1000, targetEndMsRef.current - Date.now());
      pausedRemainingMsRef.current = rem;
      phaseRef.current = 'paused';
      bellPlayer.stopKeepAlive();
      setPhase('paused');
      setRemainingSeconds(Math.ceil(rem / 1000));
    } else if (currentPhase === 'ringing') {
      // If user pauses during the alarm ring, silence alarm and pause at full interval
      const fullMs = intervalRef.current * 60_000;
      pausedRemainingMsRef.current = fullMs;
      phaseRef.current = 'paused';
      lastChimeStepRef.current = -1;
      bellPlayer.fadeOutCurrentNotes();
      bellPlayer.stopKeepAlive();
      setPhase('paused');
      setRemainingSeconds(intervalRef.current * 60);
    }
  }, []);

  const resume = useCallback(() => {
    if (phaseRef.current !== 'paused') return;
    bellPlayer.unlock();
    bellPlayer.startKeepAlive();
    const rem = Math.max(1000, pausedRemainingMsRef.current);
    phaseRef.current = 'running';
    targetEndMsRef.current = Date.now() + rem;
    setPhase('running');
    setRemainingSeconds(Math.ceil(rem / 1000));
  }, []);

  const stop = useCallback(() => {
    phaseRef.current = 'idle';
    lastChimeStepRef.current = -1;
    pausedRemainingMsRef.current = intervalRef.current * 60_000;
    bellPlayer.fadeOutCurrentNotes();
    bellPlayer.stopKeepAlive();
    setPhase('idle');
    setRemainingSeconds(intervalRef.current * 60);
  }, []);

  const changeInterval = useCallback((minutes: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(minutes)));
    intervalRef.current = clamped;
    setIntervalMinutes(clamped);

    try {
      localStorage.setItem(INTERVAL_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }

    const newDurationMs = clamped * 60_000;
    if (phaseRef.current === 'running') {
      targetEndMsRef.current = Date.now() + newDurationMs;
      setRemainingSeconds(clamped * 60);
    } else if (phaseRef.current === 'paused') {
      pausedRemainingMsRef.current = newDurationMs;
      setRemainingSeconds(clamped * 60);
    } else if (phaseRef.current === 'idle') {
      pausedRemainingMsRef.current = newDurationMs;
      setRemainingSeconds(clamped * 60);
    }
    // If ringing, intervalRef is updated so the upcoming cycle restarts with the new interval
  }, []);

  const previewChime = useCallback(() => {
    bellPlayer.unlock();
    bellPlayer.playMelodyOnce();
  }, []);

  const totalPhaseSeconds = phase === 'ringing' ? 60 : intervalMinutes * 60;

  return {
    phase,
    intervalMinutes,
    remainingSeconds,
    totalPhaseSeconds,
    todayCount,
    start,
    pause,
    resume,
    stop,
    changeInterval,
    previewChime,
  };
}
