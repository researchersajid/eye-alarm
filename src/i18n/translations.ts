export type Language = 'en' | 'bn';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function formatDigits(value: string | number, lang: Language): string {
  const str = String(value);
  if (lang === 'en') return str;
  return str.replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatClock(totalSeconds: number, lang: Language): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const raw =
    hours > 0 ? `${hours}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;

  return formatDigits(raw, lang);
}

export interface TranslationBundle {
  appName: string;
  statusNextRestIn: (time: string) => string;
  statusRestNow: string;
  statusPaused: string;
  statusReady: (mins: string) => string;
  ringSubCycle: (mins: string) => string;
  ringSubAlarmStops: (secs: string) => string;
  intervalLabel: string;
  minuteShort: string;
  custom: string;
  customPlaceholder: string;
  apply: string;
  start: string;
  pause: string;
  resume: string;
  stop: string;
  todayCount: (count: number, formattedCount: string) => string;
  popOut: string;
  poppedOut: string;
  previewChime: string;
  miniReady: string;
  miniNextRest: string;
  miniPaused: string;
  miniRestNow: string;
  switchToOtherLang: string;
  themeToDark: string;
  themeToLight: string;
  popOutFallbackHint: string;
  dismiss: string;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    appName: 'Eye Rest',
    statusNextRestIn: (time) => `Next rest in ${time}`,
    statusRestNow: 'Rest now — look away!',
    statusPaused: 'Paused',
    statusReady: (mins) => `Ready · ${mins} min interval`,
    ringSubCycle: (mins) => `${mins} min cycle`,
    ringSubAlarmStops: (secs) => `Stops in ${secs}s`,
    intervalLabel: 'Reminder interval',
    minuteShort: 'm',
    custom: 'Custom',
    customPlaceholder: 'Min',
    apply: 'Set',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    todayCount: (count, formattedCount) =>
      `Today: ${formattedCount} ${count === 1 ? 'rest' : 'rests'}`,
    popOut: 'Pop out',
    poppedOut: 'Popped out',
    previewChime: 'Preview peaceful bell',
    miniReady: 'Ready',
    miniNextRest: 'Rest in',
    miniPaused: 'Paused',
    miniRestNow: 'Look away!',
    switchToOtherLang: 'বাংলা',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    popOutFallbackHint:
      'Floating window is blocked in embedded preview — open in a browser tab for always-on-top pop-out.',
    dismiss: 'Close',
  },
  bn: {
    appName: 'চোখের বিশ্রাম',
    statusNextRestIn: (time) => `পরবর্তী বিশ্রাম ${time} পর`,
    statusRestNow: 'এখন বিশ্রাম — দূরে তাকান!',
    statusPaused: 'বিরতিতে আছে',
    statusReady: (mins) => `প্রস্তুত · প্রতি ${mins} মিনিটে`,
    ringSubCycle: (mins) => `${mins} মি. পরপর`,
    ringSubAlarmStops: (secs) => `${secs} সেকেন্ডে থামবে`,
    intervalLabel: 'বিশ্রামের বিরতি',
    minuteShort: 'মি.',
    custom: 'নিজস্ব',
    customPlaceholder: 'মিনিট',
    apply: 'সেট',
    start: 'শুরু করুন',
    pause: 'বিরতি',
    resume: 'চালু করুন',
    stop: 'বন্ধ করুন',
    todayCount: (_count, formattedCount) => `আজকের বিশ্রাম: ${formattedCount} বার`,
    popOut: 'পপ-আউট',
    poppedOut: 'খোলা আছে',
    previewChime: 'ঘণ্টার শব্দ শুনুন',
    miniReady: 'প্রস্তুত',
    miniNextRest: 'বিশ্রাম',
    miniPaused: 'বিরতি',
    miniRestNow: 'দূরে তাকান!',
    switchToOtherLang: 'English',
    themeToDark: 'ডার্ক মোড চালু করুন',
    themeToLight: 'লাইট মোড চালু করুন',
    popOutFallbackHint:
      'প্রিভিউ ফ্রেমে পপ-আউট বন্ধ থাকতে পারে — সব উইন্ডোর উপরে রাখতে আলাদা ট্যাবে খুলুন।',
    dismiss: 'বন্ধ',
  },
};
