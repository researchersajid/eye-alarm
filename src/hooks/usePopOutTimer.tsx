import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, Square } from 'lucide-react';
import {
  formatClock,
  formatDigits,
  Language,
  TranslationBundle,
} from '../i18n/translations';
import { TimerPhase } from '../hooks/useEyeRestTimer';

interface DocumentPictureInPictureAPI {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPictureAPI;
  }
}

interface UsePopOutTimerArgs {
  phase: TimerPhase;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  todayCount: number;
  lang: Language;
  isDark: boolean;
  t: TranslationBundle;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export function usePopOutTimer({
  phase,
  remainingSeconds,
  totalPhaseSeconds,
  todayCount,
  lang,
  isDark,
  t,
  onStart,
  onPause,
  onResume,
  onStop,
}: UsePopOutTimerArgs) {
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
  const [isVideoPipActive, setIsVideoPipActive] = useState(false);
  const [showFallbackNotice, setShowFallbackNotice] = useState(false);

  const pipWindowRef = useRef<Window | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isPoppedOut = Boolean(pipContainer) || isVideoPipActive;

  // Draw live Canvas frame for Video PiP fallback (Firefox/Safari/Iframe)
  const drawCanvasFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (isDark) {
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#11292e');
    } else {
      bg.addColorStop(0, '#f4faf7');
      bg.addColorStop(1, '#e8f3ee');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle border
    ctx.strokeStyle = isDark ? 'rgba(153, 246, 228, 0.18)' : 'rgba(15, 118, 110, 0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Progress circle on left
    const cx = 104;
    const cy = h / 2;
    const r = 56;
    const ratio =
      totalPhaseSeconds > 0
        ? Math.max(0, Math.min(1, remainingSeconds / totalPhaseSeconds))
        : 1;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle =
      phase === 'ringing'
        ? isDark
          ? '#fbbf24'
          : '#d97706'
        : isDark
          ? '#2dd4bf'
          : '#0f766e';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Right-side status & big countdown
    const textX = 186;
    const statusLabel =
      phase === 'ringing'
        ? t.miniRestNow
        : phase === 'running'
          ? t.miniNextRest
          : phase === 'paused'
            ? t.miniPaused
            : t.miniReady;

    ctx.fillStyle =
      phase === 'ringing'
        ? isDark
          ? '#fcd34d'
          : '#b45309'
        : isDark
          ? '#99f6e4'
          : '#0f766e';
    ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusLabel, textX, 66);

    ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
    ctx.font = '700 62px "Outfit", "Noto Sans Bengali", sans-serif';
    ctx.fillText(formatClock(remainingSeconds, lang), textX, 128);

    ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
    ctx.font = '500 18px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
    ctx.fillText(
      t.todayCount(todayCount, formatDigits(todayCount, lang)),
      textX,
      188,
    );
  }, [isDark, lang, phase, remainingSeconds, t, todayCount, totalPhaseSeconds]);

  // Redraw canvas whenever timer updates while Video PiP is active
  useEffect(() => {
    if (!isVideoPipActive) return;
    drawCanvasFrame();
  }, [drawCanvasFrame, isVideoPipActive]);

  // Sync MediaSession controls for Video PiP window
  useEffect(() => {
    if (!isVideoPipActive || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (phase === 'idle') onStart();
        else if (phase === 'paused') onResume();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (phase === 'running' || phase === 'ringing') onPause();
      });
    } catch {
      // Ignore unsupported mediaSession actions
    }
  }, [isVideoPipActive, onPause, onResume, onStart, phase]);

  // Sync Document PiP window dark class, lang & title
  useEffect(() => {
    const win = pipWindowRef.current;
    if (!win || win.closed) return;
    win.document.title = `${formatClock(remainingSeconds, lang)} · ${t.appName}`;
    win.document.documentElement.lang = lang;
    win.document.documentElement.classList.toggle('dark', isDark);
  }, [isDark, lang, remainingSeconds, t.appName]);

  const closePopOut = useCallback(async () => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
      pipWindowRef.current = null;
      setPipContainer(null);
    }
    if (document.pictureInPictureElement) {
      try {
        await document.exitPictureInPicture();
      } catch {
        // Ignore
      }
    }
    setIsVideoPipActive(false);
  }, []);

  const openVideoPipFallback = useCallback(async (): Promise<boolean> => {
    try {
      if (!canvasRef.current) {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 240;
        canvasRef.current = canvas;
      }
      if (!videoRef.current) {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.style.position = 'fixed';
        video.style.width = '1px';
        video.style.height = '1px';
        video.style.opacity = '0';
        video.style.pointerEvents = 'none';
        document.body.appendChild(video);
        videoRef.current = video;

        video.addEventListener('leavepictureinpicture', () => {
          setIsVideoPipActive(false);
        });
      }

      drawCanvasFrame();
      const canvas = canvasRef.current;
      const video = videoRef.current;

      if (!video.srcObject && typeof canvas.captureStream === 'function') {
        video.srcObject = canvas.captureStream(2);
      }

      if (typeof video.requestPictureInPicture === 'function') {
        await video.play();
        await video.requestPictureInPicture();
        setIsVideoPipActive(true);
        return true;
      }
    } catch {
      // Blocked or unsupported
    }
    return false;
  }, [drawCanvasFrame]);

  const togglePopOut = useCallback(async () => {
    if (isPoppedOut) {
      await closePopOut();
      return;
    }

    setShowFallbackNotice(false);

    // 1. Primary: Document Picture-in-Picture (interactive HTML/React floating window)
    if (window.documentPictureInPicture?.requestWindow) {
      try {
        const pipWin = await window.documentPictureInPicture.requestWindow({
          width: 300,
          height: 158,
        });

        // Copy stylesheets so Tailwind + custom fonts apply cleanly inside PiP window
        Array.from(document.styleSheets).forEach((styleSheet) => {
          try {
            const cssRules = Array.from(styleSheet.cssRules)
              .map((rule) => rule.cssText)
              .join('');
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          } catch {
            if (styleSheet.href) {
              const link = pipWin.document.createElement('link');
              link.rel = 'stylesheet';
              link.href = styleSheet.href;
              pipWin.document.head.appendChild(link);
            }
          }
        });

        pipWin.document.documentElement.classList.toggle('dark', isDark);
        pipWin.document.body.style.margin = '0';
        pipWin.document.body.style.overflow = 'hidden';

        const root = pipWin.document.createElement('div');
        root.style.height = '100vh';
        pipWin.document.body.appendChild(root);

        pipWin.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipContainer(null);
        });

        pipWindowRef.current = pipWin;
        setPipContainer(root);
        return;
      } catch {
        // Fall through to Video PiP
      }
    }

    // 2. Fallback: Canvas Video Picture-in-Picture
    const videoSucceeded = await openVideoPipFallback();
    if (!videoSucceeded) {
      setShowFallbackNotice(true);
    }
  }, [closePopOut, isDark, isPoppedOut, openVideoPipFallback]);

  // Clean up hidden video element on unmount
  useEffect(() => {
    return () => {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
      }
      if (videoRef.current && videoRef.current.parentNode) {
        videoRef.current.parentNode.removeChild(videoRef.current);
      }
    };
  }, []);

  const renderPopOutPortal = () => {
    if (!pipContainer) return null;

    const statusLabel =
      phase === 'ringing'
        ? t.statusRestNow
        : phase === 'running'
          ? t.miniNextRest
          : phase === 'paused'
            ? t.statusPaused
            : t.miniReady;

    return createPortal(
      <div className="h-screen w-screen flex flex-col justify-between p-3.5 bg-gradient-to-br from-[#eff7f3] to-[#e4f0ea] dark:from-slate-900 dark:to-[#0f2428] text-slate-900 dark:text-slate-100 select-none">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-xs font-semibold truncate ${
              phase === 'ringing'
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-teal-800 dark:text-teal-300'
            }`}
          >
            {statusLabel}
          </span>
          <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {t.todayCount(todayCount, formatDigits(todayCount, lang))}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-display tabular-nums text-4xl font-semibold tracking-tight">
            {formatClock(remainingSeconds, lang)}
          </span>

          <div className="flex items-center gap-1.5">
            {phase === 'idle' ? (
              <button
                type="button"
                onClick={onStart}
                className="h-9 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{t.start}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={phase === 'paused' ? onResume : onPause}
                  aria-label={phase === 'paused' ? t.resume : t.pause}
                  className="h-9 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1"
                >
                  {phase === 'paused' ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{t.resume}</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>{t.pause}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={t.stop}
                  className="h-9 px-2.5 rounded-xl bg-slate-900/10 hover:bg-slate-900/15 dark:bg-white/10 dark:hover:bg-white/20 text-xs font-semibold flex items-center"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>,
      pipContainer,
    );
  };

  return {
    isPoppedOut,
    togglePopOut,
    showFallbackNotice,
    dismissFallbackNotice: () => setShowFallbackNotice(false),
    renderPopOutPortal,
  };
}
