import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Eye, Languages, Moon, Sun, X } from 'lucide-react';
import { NatureBackground } from './components/NatureBackground';
import { TimerCard } from './components/TimerCard';
import { FloatingMiniController } from './components/FloatingMiniController';
import { useEyeRestTimer } from './hooks/useEyeRestTimer';
import { usePopOutTimer } from './hooks/usePopOutTimer';
import { formatClock, Language, TRANSLATIONS } from './i18n/translations';

const LANG_STORAGE_KEY = 'eyerest_language';
const THEME_STORAGE_KEY = 'eyerest_theme';

function loadInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage errors
  }
  return false;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadInitialLanguage());
  const [isDark, setIsDark] = useState<boolean>(() => loadInitialTheme());

  const timer = useEyeRestTimer();
  const t = TRANSLATIONS[lang];

  const popOut = usePopOutTimer({
    phase: timer.phase,
    remainingSeconds: timer.remainingSeconds,
    totalPhaseSeconds: timer.totalPhaseSeconds,
    todayCount: timer.todayCount,
    lang,
    isDark,
    t,
    onStart: timer.start,
    onPause: timer.pause,
    onResume: timer.resume,
    onStop: timer.stop,
  });

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Sync language attribute & localStorage
  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  // Keep browser tab title informative in the background
  useEffect(() => {
    const timeStr = formatClock(timer.remainingSeconds, lang);
    if (timer.phase === 'ringing') {
      document.title = `${t.statusRestNow} · ${t.appName}`;
    } else if (timer.phase === 'running') {
      document.title = `(${timeStr}) ${t.appName}`;
    } else if (timer.phase === 'paused') {
      document.title = `${t.statusPaused} (${timeStr}) · ${t.appName}`;
    } else {
      document.title = t.appName;
    }
  }, [lang, t.appName, t.statusPaused, t.statusRestNow, timer.phase, timer.remainingSeconds]);

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'bn' : 'en'));
  };

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative h-dvh w-full overflow-hidden flex flex-col justify-between">
        <NatureBackground isDark={isDark} />

        {/* Top row: subtle brand identity + top-right grouped Language & Theme toggles */}
        <header className="relative z-20 shrink-0 flex items-center justify-between gap-4 px-3.5 pt-2.5 pb-1 sm:px-6 sm:pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white/62 dark:bg-slate-900/62 backdrop-blur-md border border-white/55 dark:border-teal-200/12 shadow-xs">
            <Eye className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
            <span className="font-display text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          {/* Grouped top-right controls: Language (বাংলা / English) + Theme (Sun / Moon) */}
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border border-white/60 dark:border-teal-200/15 shadow-xs shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={toggleLanguage}
              aria-label={t.switchToOtherLang}
              className="min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-900/6 dark:hover:bg-white/10 transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Languages className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300 shrink-0" />
              <span>{t.switchToOtherLang}</span>
            </motion.button>

            <div className="h-4 w-px bg-slate-900/10 dark:bg-white/15" aria-hidden="true" />

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              aria-label={isDark ? t.themeToLight : t.themeToDark}
              title={isDark ? t.themeToLight : t.themeToDark}
              className="min-h-[36px] min-w-[36px] rounded-xl text-slate-800 dark:text-slate-100 hover:bg-slate-900/6 dark:hover:bg-white/10 transition-colors duration-150 inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-flex"
                  >
                    <Sun className="w-4 h-4 text-amber-300" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="inline-flex"
                  >
                    <Moon className="w-4 h-4 text-teal-800" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </header>

        {/* Center Stage: Single compact centered glass card */}
        <main className="relative z-10 flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-1">
          <TimerCard
            phase={timer.phase}
            intervalMinutes={timer.intervalMinutes}
            remainingSeconds={timer.remainingSeconds}
            totalPhaseSeconds={timer.totalPhaseSeconds}
            todayCount={timer.todayCount}
            lang={lang}
            t={t}
            isPoppedOut={popOut.isPoppedOut}
            onStart={timer.start}
            onPause={timer.pause}
            onResume={timer.resume}
            onStop={timer.stop}
            onChangeInterval={timer.changeInterval}
            onPreviewChime={timer.previewChime}
            onTogglePopOut={() => void popOut.togglePopOut()}
          />

          <AnimatePresence>
            {popOut.showFallbackNotice && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.2 }}
                className="mt-2 max-w-[366px] sm:max-w-[420px] px-3.5 py-2 rounded-2xl bg-white/88 dark:bg-slate-900/88 backdrop-blur-md border border-slate-900/10 dark:border-white/15 shadow-md flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200"
              >
                <span>{t.popOutFallbackHint}</span>
                <button
                  type="button"
                  onClick={popOut.dismissFallbackNotice}
                  aria-label={t.dismiss}
                  className="p-1 rounded-lg hover:bg-slate-900/8 dark:hover:bg-white/10 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Zone: Floating Mini-Controller (in flex bottom slot on phone so it never covers the card; fixed bottom-right on md+) */}
        <div className="relative z-20 shrink-0 flex justify-center px-3 pb-2.5 pt-1 md:p-0">
          <FloatingMiniController
            phase={timer.phase}
            remainingSeconds={timer.remainingSeconds}
            lang={lang}
            t={t}
            onStart={timer.start}
            onPause={timer.pause}
            onResume={timer.resume}
            onStop={timer.stop}
          />
        </div>

        {/* Document PiP React portal when active */}
        {popOut.renderPopOutPortal()}
      </div>
    </MotionConfig>
  );
}
