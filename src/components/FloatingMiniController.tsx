import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Pause, Play, Square } from 'lucide-react';
import { formatClock, Language, TranslationBundle } from '../i18n/translations';
import { TimerPhase } from '../hooks/useEyeRestTimer';

interface FloatingMiniControllerProps {
  phase: TimerPhase;
  remainingSeconds: number;
  lang: Language;
  t: TranslationBundle;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export const FloatingMiniController: React.FC<FloatingMiniControllerProps> = ({
  phase,
  remainingSeconds,
  lang,
  t,
  onStart,
  onPause,
  onResume,
  onStop,
}) => {
  const formattedTime = formatClock(remainingSeconds, lang);

  const label = (() => {
    if (phase === 'ringing') return t.miniRestNow;
    if (phase === 'running') return t.miniNextRest;
    if (phase === 'paused') return t.miniPaused;
    return t.miniReady;
  })();

  return (
    <motion.aside
      aria-label={t.appName}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28, delay: 0.08 }}
      className="md:fixed md:bottom-5 md:right-5 z-20 inline-flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 rounded-2xl bg-white/78 dark:bg-slate-900/80 backdrop-blur-xl border border-white/65 dark:border-teal-200/15 shadow-[0_10px_30px_rgba(15,45,38,0.14)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-colors duration-300"
    >
      <div className="flex items-center gap-2 pr-1">
        <AnimatePresence initial={false}>
          {phase === 'ringing' && (
            <motion.span
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: [1, 1.15, 1] }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="flex items-center"
            >
              <BellRing
                aria-hidden="true"
                className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0"
              />
            </motion.span>
          )}
        </AnimatePresence>

        <span className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {label}
        </span>

        <span className="font-display tabular-nums text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
          {formattedTime}
        </span>
      </div>

      <div className="h-4 w-px bg-slate-900/10 dark:bg-white/15 shrink-0" />

      <div className="flex items-center gap-1">
        {phase === 'idle' ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onStart}
            aria-label={t.start}
            title={t.start}
            className="min-h-[34px] px-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center gap-1 transition-colors duration-150 whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{t.start}</span>
          </motion.button>
        ) : (
          <>
            {phase === 'paused' ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onResume}
                aria-label={t.resume}
                title={t.resume}
                className="min-h-[34px] min-w-[34px] px-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1 transition-colors duration-150 whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                <span className="hidden sm:inline">{t.resume}</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onPause}
                aria-label={t.pause}
                title={t.pause}
                className="min-h-[34px] min-w-[34px] px-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1 transition-colors duration-150 whitespace-nowrap"
              >
                <Pause className="w-3 h-3 fill-current" />
                <span className="hidden sm:inline">{t.pause}</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onStop}
              aria-label={t.stop}
              title={t.stop}
              className="min-h-[34px] min-w-[34px] px-2.5 rounded-xl bg-slate-900/7 hover:bg-slate-900/14 dark:bg-white/10 dark:hover:bg-white/18 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1 transition-colors duration-150 whitespace-nowrap"
            >
              <Square className="w-3 h-3 fill-current" />
              <span className="hidden sm:inline">{t.stop}</span>
            </motion.button>
          </>
        )}
      </div>
    </motion.aside>
  );
};
