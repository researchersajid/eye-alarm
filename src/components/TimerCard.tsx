import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Pause,
  PictureInPicture2,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import {
  formatClock,
  formatDigits,
  Language,
  TranslationBundle,
} from '../i18n/translations';
import { TimerPhase } from '../hooks/useEyeRestTimer';

const PRESET_MINUTES = [5, 10, 15, 20, 30, 45, 60] as const;

interface TimerCardProps {
  phase: TimerPhase;
  intervalMinutes: number;
  remainingSeconds: number;
  totalPhaseSeconds: number;
  todayCount: number;
  lang: Language;
  t: TranslationBundle;
  isPoppedOut: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onChangeInterval: (minutes: number) => void;
  onPreviewChime: () => void;
  onTogglePopOut: () => void;
}

export const TimerCard: React.FC<TimerCardProps> = ({
  phase,
  intervalMinutes,
  remainingSeconds,
  totalPhaseSeconds,
  todayCount,
  lang,
  t,
  isPoppedOut,
  onStart,
  onPause,
  onResume,
  onStop,
  onChangeInterval,
  onPreviewChime,
  onTogglePopOut,
}) => {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customDraft, setCustomDraft] = useState(String(intervalMinutes));

  const isPreset = (PRESET_MINUTES as readonly number[]).includes(intervalMinutes);
  const formattedClock = formatClock(remainingSeconds, lang);
  const formattedInterval = formatDigits(intervalMinutes, lang);
  const formattedRemainingSecs = formatDigits(remainingSeconds, lang);
  const formattedTodayCount = formatDigits(todayCount, lang);

  // SVG countdown ring geometry
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const progressRatio =
    totalPhaseSeconds > 0
      ? Math.max(0, Math.min(1, remainingSeconds / totalPhaseSeconds))
      : 1;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const statusText = (() => {
    if (phase === 'ringing') return t.statusRestNow;
    if (phase === 'running') return t.statusNextRestIn(formattedClock);
    if (phase === 'paused') return t.statusPaused;
    return t.statusReady(formattedInterval);
  })();

  const handleOpenCustom = () => {
    setCustomDraft(String(intervalMinutes));
    setShowCustomInput((prev) => !prev);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customDraft);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
      onChangeInterval(Math.round(parsed));
      setShowCustomInput(false);
    }
  };

  return (
    <motion.section
      aria-label={t.appName}
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className="relative w-full max-w-[366px] sm:max-w-[420px] rounded-3xl bg-white/76 dark:bg-slate-900/74 backdrop-blur-xl border border-white/65 dark:border-teal-200/15 shadow-[0_20px_50px_rgba(15,45,38,0.14)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.5)] px-4 py-4 sm:px-6 sm:py-5 transition-colors duration-300"
    >
      {/* Top status line + quiet chime preview */}
      <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
        <div className="min-w-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={phase}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`text-sm sm:text-[15px] font-semibold truncate transition-colors duration-200 ${
                phase === 'ringing'
                  ? 'text-amber-700 dark:text-amber-300'
                  : phase === 'running'
                    ? 'text-teal-800 dark:text-teal-200'
                    : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {statusText}
            </motion.p>
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          onClick={onPreviewChime}
          title={t.previewChime}
          aria-label={t.previewChime}
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 shrink-0"
        >
          <Volume2 className="w-4 h-4" />
        </motion.button>
      </div>

      {/* Big Countdown Ring */}
      <div className="relative flex items-center justify-center my-1 sm:my-2">
        <AnimatePresence>
          {phase === 'ringing' && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{
                opacity: [0.3, 0.65, 0.3],
                scale: [0.98, 1.08, 0.98],
              }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-amber-400/25 dark:bg-amber-300/18 blur-xl pointer-events-none"
            />
          )}
        </AnimatePresence>

        <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="w-full h-full -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="restRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0f766e" />
                <stop offset="100%" stopColor="#2e9f76" />
              </linearGradient>
              <linearGradient id="ringingRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>

            {/* Track circle */}
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-slate-900/8 dark:text-white/10"
            />

            {/* Fluid spring/eased progress arc */}
            <motion.circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={
                phase === 'ringing'
                  ? 'url(#ringingRingGradient)'
                  : 'url(#restRingGradient)'
              }
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>

          {/* Center readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="font-display tabular-nums text-[2rem] sm:text-[2.65rem] leading-none font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {formattedClock}
            </span>
            <span className="mt-1.5 text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
              {phase === 'ringing'
                ? t.ringSubAlarmStops(formattedRemainingSecs)
                : t.ringSubCycle(formattedInterval)}
            </span>
          </div>
        </div>
      </div>

      {/* Interval Picker with shared layoutId sliding highlight */}
      <div className="mt-2.5 sm:mt-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {t.intervalLabel}
          </span>
          {!isPreset && !showCustomInput && (
            <span className="text-xs font-medium tabular-nums text-teal-700 dark:text-teal-300">
              {formattedInterval} {t.minuteShort}
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {PRESET_MINUTES.map((mins) => {
            const active = intervalMinutes === mins && !showCustomInput;
            return (
              <motion.button
                key={mins}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setShowCustomInput(false);
                  onChangeInterval(mins);
                }}
                className={`relative h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-medium tabular-nums whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                  active
                    ? 'text-white dark:text-slate-950'
                    : 'bg-slate-900/5 dark:bg-white/8 text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/14'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="intervalActivePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-teal-700 dark:bg-teal-500 shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {formatDigits(mins, lang)}
                  {t.minuteShort}
                </span>
              </motion.button>
            );
          })}

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={handleOpenCustom}
            className={`relative h-9 sm:h-10 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap px-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
              showCustomInput || !isPreset
                ? 'text-white dark:text-slate-950'
                : 'bg-slate-900/5 dark:bg-white/8 text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/14'
            }`}
          >
            {(showCustomInput || !isPreset) && (
              <motion.span
                layoutId="intervalActivePill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-teal-700 dark:bg-teal-500 shadow-sm"
              />
            )}
            <span className="relative z-10">
              {!isPreset && !showCustomInput
                ? `${formattedInterval}${t.minuteShort}`
                : t.custom}
            </span>
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {showCustomInput && (
            <motion.form
              onSubmit={handleCustomSubmit}
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden flex items-center gap-2"
            >
              <input
                type="number"
                min={1}
                max={180}
                step={1}
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                placeholder={t.customPlaceholder}
                aria-label={t.customPlaceholder}
                autoFocus
                className="h-9 flex-1 min-w-0 rounded-xl bg-white/85 dark:bg-slate-800/90 border border-slate-900/12 dark:border-white/15 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.96 }}
                className="h-9 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-150"
              >
                {t.apply}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Primary Action Controls: Start / Pause / Resume / Stop */}
      <div className="mt-3 sm:mt-4 flex items-center gap-2.5">
        {phase === 'idle' ? (
          <motion.button
            key="start-btn"
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            onClick={onStart}
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.start}</span>
          </motion.button>
        ) : (
          <>
            {phase === 'paused' ? (
              <motion.button
                key="resume-btn"
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                onClick={onResume}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t.resume}</span>
              </motion.button>
            ) : (
              <motion.button
                key="pause-btn"
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                onClick={onPause}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>{t.pause}</span>
              </motion.button>
            )}

            <motion.button
              key="stop-btn"
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              onClick={onStop}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-900/7 hover:bg-slate-900/12 dark:bg-white/10 dark:hover:bg-white/16 text-slate-800 dark:text-slate-100 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{t.stop}</span>
            </motion.button>
          </>
        )}
      </div>

      {/* Card Footer: Today's rest count (unboxed text) + Pop-out button */}
      <div className="mt-3 sm:mt-3.5 pt-2.5 sm:pt-3 border-t border-slate-900/8 dark:border-white/10 flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-medium tabular-nums text-slate-600 dark:text-slate-300 truncate">
          {t.todayCount(todayCount, formattedTodayCount)}
        </span>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onTogglePopOut}
          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
            isPoppedOut
              ? 'bg-teal-700/12 text-teal-800 dark:bg-teal-400/18 dark:text-teal-200'
              : 'bg-slate-900/5 hover:bg-slate-900/10 dark:bg-white/8 dark:hover:bg-white/14 text-slate-700 dark:text-slate-200'
          }`}
        >
          <PictureInPicture2 className="w-3.5 h-3.5" />
          <span>{isPoppedOut ? t.poppedOut : t.popOut}</span>
        </motion.button>
      </div>
    </motion.section>
  );
};
