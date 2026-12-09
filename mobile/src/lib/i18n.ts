// App UI strings (not religious text). Arabic and English are both required
// from the first release (AGENTS.md section 8).
export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: unknown): v is Locale => v === "ar" || v === "en";

const ar = {
  appName: "تذكير",
  tagline: "رفيقك اليومي للصلاة والقرآن والأذكار",
  today: "اليوم",
  settings: "الإعدادات",
  back: "رجوع",
  language: "لغة التطبيق",
  theme: "المظهر",
  themes: { system: "حسب الجهاز", light: "فاتح", dark: "داكن" },
  building: "نسخة تجريبية أولى: نبني التطبيق خطوة بخطوة.",
  hijriCalendar: "تقويم أم القرى",
  hijri: {
    months: ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"],
    format: "{day} {month} {year} هـ",
  },
};

const en: typeof ar = {
  appName: "Tazkeer",
  tagline: "Your daily companion for prayer, Quran and adhkar",
  today: "Today",
  settings: "Settings",
  back: "Back",
  language: "App language",
  theme: "Appearance",
  themes: { system: "Device setting", light: "Light", dark: "Dark" },
  building: "First test build: the app is being built step by step.",
  hijriCalendar: "Umm al-Qura calendar",
  hijri: {
    months: ["Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhu al-Qa'dah", "Dhu al-Hijjah"],
    format: "{day} {month} {year} AH",
  },
};

export const dictionaries = { ar, en } as const;
export type Dictionary = typeof ar;
export const languageNames: Record<Locale, string> = { ar: "العربية", en: "English" };
