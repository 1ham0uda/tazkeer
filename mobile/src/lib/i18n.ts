// UI strings (not religious text). The app uses the website's dictionaries
// (packages/core/src/i18n) so both say the same thing, plus a few phone-only
// strings and replacements where the website text mentions the browser or the
// account. Arabic and English are both required (AGENTS.md section 8).
import arCore from "@tazkeer/core/i18n/ar.json";
import enCore from "@tazkeer/core/i18n/en.json";

export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (v: unknown): v is Locale => v === "ar" || v === "en";
export const languageNames: Record<Locale, string> = { ar: "العربية", en: "English" };

const arApp = {
  name: "تذكير",
  tagline: "رفيقك اليومي للصلاة والقرآن والأذكار",
  tabs: { prayer: "المواقيت", qibla: "القبلة", hijri: "الهجري", settings: "الإعدادات" },
  back: "رجوع",
  settings: "الإعدادات",
  language: "لغة التطبيق",
  theme: "المظهر",
  themes: { system: "حسب الجهاز", light: "فاتح", dark: "داكن" },
  version: "الإصدار {v}",
  openSettings: "افتح إعدادات الهاتف",
  locationOff: "إذن الموقع مغلق لتطبيق تذكير. يمكنك تشغيله من إعدادات الهاتف، أو البحث عن مدينتك.",
  servicesOff: "خدمات الموقع مغلقة في الهاتف. شغّلها من الإعدادات، أو ابحث عن مدينتك.",
  calibrate: "دقة البوصلة منخفضة الآن. حرّك الهاتف في الهواء على شكل الرقم 8.",
  alerts: {
    title: "تنبيهات الصلاة",
    open: "تنبيهات الصلاة",
    lead: "تنبيه عند دخول وقت كل صلاة. تُجدول على هذا الهاتف، ولا يُرسل شيء إلى أي خادم.",
    prayersLabel: "نبّهني عند",
    before: "تذكير قبل الصلاة",
    beforeNone: "بلا تذكير",
    beforeN: "قبلها بـ {n}",
    sound: "الصوت",
    soundOn: "صوت التنبيه",
    soundOff: "صامت",
    denied: "التنبيهات مغلقة لتطبيق تذكير. شغّلها من إعدادات الهاتف.",
    scheduledUntil: "مجدولة حتى {date}. افتح التطبيق كل بضعة أيام لتبقى الجدولة محدّثة.",
    delayNote: "نظام الهاتف هو الذي يقرّر وقت ظهور التنبيهات، وقد يؤخرها أو يكتمها، مثلًا في وضع توفير البطارية أو التركيز. لا تعتمد عليها وحدها.",
    adhanNote: "سيُضاف صوت الأذان كاملًا بعد اختيار تسجيل حقوقه واضحة، وحتى ذلك الحين يُستخدم صوت التنبيه في الهاتف.",
    noLocation: "اختر مكانك أولًا من تبويب المواقيت.",
    bodyTime: "حان وقت صلاة {prayer} · {time} · {place}",
    bodyBefore: "صلاة {prayer} بعد {n} · {time}",
  },
};

const enApp: typeof arApp = {
  name: "Tazkeer",
  tagline: "Your daily companion for prayer, Quran and adhkar",
  tabs: { prayer: "Prayer times", qibla: "Qibla", hijri: "Hijri", settings: "Settings" },
  back: "Back",
  settings: "Settings",
  language: "App language",
  theme: "Appearance",
  themes: { system: "Device setting", light: "Light", dark: "Dark" },
  version: "Version {v}",
  openSettings: "Open phone settings",
  locationOff: "Location access is off for Tazkeer. You can turn it on in the phone's settings, or search for your city.",
  servicesOff: "Location services are off on this phone. Turn them on in Settings, or search for your city.",
  calibrate: "Compass accuracy is low right now. Move the phone in a figure 8.",
  alerts: {
    title: "Prayer notifications",
    open: "Prayer notifications",
    lead: "A notification when each prayer time begins. They are scheduled on this phone; nothing is sent to a server.",
    prayersLabel: "Notify me at",
    before: "Reminder before the prayer",
    beforeNone: "No reminder",
    beforeN: "{n} before",
    sound: "Sound",
    soundOn: "Notification sound",
    soundOff: "Silent",
    denied: "Notifications are off for Tazkeer. Turn them on in the phone's settings.",
    scheduledUntil: "Scheduled until {date}. Open the app every few days so the schedule stays up to date.",
    delayNote: "The phone's system decides when notifications appear and can delay or silence them, for example in battery saver or Focus mode. Don't rely on them alone.",
    adhanNote: "The full adhan sound will be added once a recording with clear rights is chosen; until then the phone's notification sound is used.",
    noLocation: "Choose your location first, from the prayer times tab.",
    bodyTime: "It is time for {prayer} · {time} · {place}",
    bodyBefore: "{prayer} in {n} · {time}",
  },
};

type Core = typeof arCore;

function forPhone(core: Core, phone: {
  privacy: string;
  unsupported: string;
  autoLocationHint: string;
  compassUnavailable: string;
  needPermission: string;
  adjustHint: string;
}) {
  return {
    ...core,
    prayer: {
      ...core.prayer,
      privacy: phone.privacy,
      autoLocationHint: phone.autoLocationHint,
      errors: { ...core.prayer.errors, unsupported: phone.unsupported },
    },
    qibla: { ...core.qibla, compassUnavailable: phone.compassUnavailable, needPermission: phone.needPermission },
    hijri: { ...core.hijri, adjust: { ...core.hijri.adjust, hint: phone.adjustHint } },
  };
}

const ar = {
  ...forPhone(arCore, {
    privacy: "تُحسب المواقيت على هاتفك، ويُحفظ اختيارك على هذا الهاتف فقط.",
    unsupported: "تحديد الموقع غير متاح على هذا الهاتف. ابحث عن مدينتك.",
    autoLocationHint:
      "يعمل عند اختيار «موقعي الحالي»، ويستخدم إذن الموقع الذي أعطيته للتطبيق دون أن يطلبه مرة أخرى. إذا انتقلت إلى مدينة أخرى تتغير المواقيت معك.",
    compassUnavailable: "لا تتوفر بوصلة على هذا الهاتف. استخدم الدرجة المكتوبة مع أي بوصلة.",
    needPermission: "لعرض اتجاه القبلة على بوصلة هاتفك، اضغط الزر ثم اسمح بالوصول إلى الموقع. يستخدمه الهاتف لمعرفة اتجاهه، ولا يُرسل إلى أي جهة.",
    adjustHint: "إذا بدأ الشهر في بلدك (بالرؤية مثلًا) في يوم مختلف عن تقويم أم القرى، عدّل التاريخ هنا. يُطبَّق على كل التواريخ الهجرية في التطبيق.",
  }),
  app: arApp,
};

const en: typeof ar = {
  ...forPhone(enCore as Core, {
    privacy: "Times are calculated on your phone. Your choice is saved on this phone only.",
    unsupported: "Location is not available on this phone. Search for your city.",
    autoLocationHint:
      "Works when you chose “my current location”, using the location permission you already gave the app; it never asks again. When you move to another city the times change with you.",
    compassUnavailable: "No compass is available on this phone. Use the degrees shown with any compass.",
    needPermission: "To show the Qibla on your phone's compass, tap the button and allow location access. The phone uses it to know its heading; it is not sent anywhere.",
    adjustHint: "If the month in your country (for example by moon sighting) starts on a different day than the Umm al-Qura calendar, adjust it here. It applies to every Hijri date in the app.",
  }),
  app: enApp,
};

export const dictionaries = { ar, en } as const;
export type Dictionary = typeof ar;

/** "5 minutes" / "٥ دقائق": Arabic counted noun (3–10 takes the plural). */
export function minutesText(n: number, locale: Locale): string {
  const num = new Intl.NumberFormat(locale).format(n);
  if (locale === "ar") return `${num} ${n >= 3 && n <= 10 ? "دقائق" : "دقيقة"}`;
  return `${num} ${n === 1 ? "minute" : "minutes"}`;
}

/** Fills {name} placeholders, as on the website. */
export const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
