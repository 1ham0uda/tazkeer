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
  tabs: { prayer: "المواقيت", quran: "القرآن", adhkar: "الأذكار", qibla: "القبلة", more: "المزيد", hijri: "الهجري", settings: "الإعدادات" },
  more: "المزيد",
  report: "أبلغ عن خطأ",
  reader: {
    continue: "تابع القراءة",
    lastPlace: "{surah} · صفحة {page}",
    bookmarks: "العلامات المرجعية",
    noBookmarks: "لا توجد علامات بعد. اضغط رقم أي آية لحفظها.",
    savedLocal: "العلامات وآخر موضع محفوظة على هذا الهاتف.",
    includeEnglish: "ابحث في الترجمة الإنجليزية أيضًا",
    firstN: "تُعرض أول {n} نتيجة.",
    searchNote: "البحث في النص العربي (دون اعتبار التشكيل والإملاء، عبر نسخة تنزيل المبسطة) وفي الترجمة الإنجليزية، والنتائج بالرسم العثماني. يتم البحث على هاتفك ولا يُحفظ ما تبحث عنه.",
  },
  adhkarCounts: "العدّاد محفوظ على هذا الهاتف، ويبدأ من جديد كل يوم.",
  tasbihLocal: "محفوظ على هذا الهاتف.",
  account: {
    syncTitle: "المزامنة مع حسابك",
    syncWhat: "يُحفظ في حسابك ويظهر على الموقع وعلى أي هاتف تدخل منه: العلامات المرجعية وآخر موضع قراءة، وعدادات الأذكار والسبحة، ومكانك (مقرّبًا لنحو كيلومتر) واختيارات المواقيت، والمظهر وحجم خط المصحف والتفسير المعروض وتعديل التاريخ الهجري.",
    syncedAt: "آخر مزامنة: {time}",
    syncing: "جارٍ المزامنة…",
    waiting: "توجد تغييرات لم تُرسل بعد لعدم وجود اتصال، وستُرسل تلقائيًا عند الاتصال.",
    syncNow: "زامن الآن",
    expired: "انتهت جلستك على هذا الهاتف. سجّل الدخول مرة أخرى لتستمر المزامنة؛ ما حفظته على الهاتف باقٍ.",
    signOutNote: "عند تسجيل الخروج تُحذف من هذا الهاتف بياناتك الخاصة (العدادات والسبحة والعلامات وموضع القراءة والمكان)، وتبقى محفوظة في حسابك.",
    messagesOnSite: "تُعرض رسائلك وردودنا على موقع تذكير.",
    deleteConfirm: "حذف حسابك نهائيًا؟ لا يمكن التراجع عن ذلك.",
    cancel: "إلغاء",
    nameSavedShort: "تم الحفظ.",
  },
  hadithPack: {
    lead: "تُنزَّل كتب الحديث من موقع تذكير، كتابًا كتابًا، ثم تقرؤها على الهاتف دون اتصال. يُتحقق من بصمة كل ملف قبل حفظه.",
    size: "حجم الكتب الستة معًا نحو ٥٠ ميغابايت، ونحو ٨٥ ميغابايت مع ملفات البحث.",
    includeSearch: "نزّل ملفات البحث مع كل كتاب (لتبحث فيه دون اتصال)",
    searchNeedsDownload: "نزّل كتابًا على الأقل مع ملفات البحث لتبحث فيه على هاتفك.",
    searchOnlyDownloaded: "يُبحث في الكتب المنزلة مع ملفات البحث فقط.",
    noSearch: "بدون بحث",
    download: "تنزيل",
    downloading: "جارٍ التنزيل… {done} من {total} ملف",
    cancel: "إيقاف",
    resumeNote: "إذا توقف التنزيل يكمل من حيث انتهى.",
    onPhone: "على هذا الهاتف",
    notOnPhone: "غير منزَّل",
    open: "افتح",
    remove: "احذف من الهاتف",
    removeConfirm: "حذف {book} من الهاتف؟ يمكنك تنزيله مرة أخرى.",
    checkUpdate: "تحقق من وجود تحديث",
    upToDate: "الكتب المنزلة هي أحدث نسخة.",
    updateAvailable: "توجد نسخة أحدث من الموقع. نزّل الكتاب مرة أخرى لتحديثه، وتبقى النسخة الحالية حتى يكتمل التنزيل.",
    update: "حدّث",
    privacy: "لا يُرسل التطبيق إلى الموقع شيئًا غير طلب الملفات نفسها.",
    showTranslation: "اعرض الترجمة الإنجليزية",
    share: "مشاركة",
    errors: {
      offline: "لا يوجد اتصال بالإنترنت. حاول مرة أخرى عند الاتصال.",
      server: "تعذّر التنزيل من الموقع الآن. حاول لاحقًا.",
      checksum: "وصل ملف لا يطابق بصمته فلم يُحفظ. حاول مرة أخرى لاحقًا.",
      damaged: "ملفات هذا الكتاب على الهاتف تالفة، ولذلك لا نعرضها. احذف الكتاب ثم نزّله مرة أخرى.",
      storage: "تعذّر الحفظ على الهاتف. تأكد من وجود مساحة كافية.",
    },
  },
  sources: {
    builtIn: "المحتوى داخل هذا الإصدار",
    builtInNote: "تُبنى هذه الحزم من نفس ملفات الموقع، ويُتحقق من بصمة كل ملف (sha256) قبل إدخاله في التطبيق.",
    licence: "نص الرخصة",
    notice: "إشعار مشروع تنزيل",
    cldr: "أسماء الدول · رخصة يونيكود (الإصدار 3)",
  },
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
  tabs: { prayer: "Prayer", quran: "Quran", adhkar: "Adhkar", qibla: "Qibla", more: "More", hijri: "Hijri", settings: "Settings" },
  more: "More",
  report: "Report an error",
  reader: {
    continue: "Continue reading",
    lastPlace: "{surah} · page {page}",
    bookmarks: "Bookmarks",
    noBookmarks: "No bookmarks yet. Tap any ayah number to save it.",
    savedLocal: "Bookmarks and your last place are saved on this phone.",
    includeEnglish: "Also search the English translation",
    firstN: "Showing the first {n} results.",
    searchNote: "Searches the Arabic text (ignoring diacritics and spelling, via Tanzil's simple edition) and the English translation; results show the Uthmani text. The search runs on your phone and nothing you search for is kept.",
  },
  adhkarCounts: "The counter is kept on this phone and starts again each day.",
  tasbihLocal: "Saved on this phone.",
  account: {
    syncTitle: "Sync with your account",
    syncWhat: "Kept in your account and shown on the website and any phone you sign in on: bookmarks and your last reading place, adhkar and tasbih counts, your location (rounded to about a kilometre) and prayer-time choices, appearance, Mushaf text size, the notes shown and the Hijri adjustment.",
    syncedAt: "Last synced: {time}",
    syncing: "Syncing…",
    waiting: "Some changes have not been sent yet because there is no connection; they will be sent automatically.",
    syncNow: "Sync now",
    expired: "Your session on this phone has ended. Log in again to keep syncing; what you saved on the phone is still here.",
    signOutNote: "Logging out removes your private data from this phone (counts, tasbih, bookmarks, reading place and location); it stays in your account.",
    messagesOnSite: "Your messages and our replies are shown on the Tazkeer website.",
    deleteConfirm: "Delete your account permanently? This cannot be undone.",
    cancel: "Cancel",
    nameSavedShort: "Saved.",
  },
  hadithPack: {
    lead: "The hadith books are downloaded from the Tazkeer website, one book at a time, then read on your phone with no connection. Every file's fingerprint is checked before it is saved.",
    size: "The six books together are about 50 MB, or about 85 MB with the search files.",
    includeSearch: "Download the search files with each book (to search it offline)",
    searchNeedsDownload: "Download at least one book with its search files to search on your phone.",
    searchOnlyDownloaded: "Only books downloaded with their search files are searched.",
    noSearch: "No search",
    download: "Download",
    downloading: "Downloading… {done} of {total} files",
    cancel: "Stop",
    resumeNote: "If the download stops, it continues from where it ended.",
    onPhone: "On this phone",
    notOnPhone: "Not downloaded",
    open: "Open",
    remove: "Remove from phone",
    removeConfirm: "Remove {book} from this phone? You can download it again.",
    checkUpdate: "Check for an update",
    upToDate: "The downloaded books are the latest version.",
    updateAvailable: "A newer version is on the website. Download the book again to update it; the current version stays until the download is complete.",
    update: "Update",
    privacy: "The app sends the website nothing except the requests for the files themselves.",
    showTranslation: "Show the English translation",
    share: "Share",
    errors: {
      offline: "No internet connection. Try again when you are connected.",
      server: "The download from the website failed. Try again later.",
      checksum: "A file did not match its fingerprint, so it was not saved. Try again later.",
      damaged: "This book's files on the phone are damaged, so they are not shown. Remove the book and download it again.",
      storage: "Could not save on the phone. Check that there is enough space.",
    },
  },
  sources: {
    builtIn: "Content in this version",
    builtInNote: "These packs are built from the same files as the website; every file's fingerprint (sha256) is checked before it goes into the app.",
    licence: "Licence text",
    notice: "Tanzil Project notice",
    cldr: "Country names · Unicode License v3",
  },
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
