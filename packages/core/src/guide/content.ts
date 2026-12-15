/**
 * The user guide (docs/19_USER_GUIDE_PLAN.md, ADR 0027): one source for the
 * cards, the "?" button, the feature tips and the full guide page, on the
 * website and in the app.
 *
 * Usage instructions only: no religious text belongs here. Buttons are named
 * by their dictionary key in braces, e.g. {quran.reader.listenOnly}, so a
 * renamed button renames itself here; web/tests/guide.test.ts checks each key.
 */
export type Surface = "web" | "app";
export type Text = { ar: string; en: string };
export type Step = Text & { on?: Surface };
export type Task = {
  /** Stable: kept on devices as "seen" and "used". */
  id: string;
  title: Text;
  steps: Step[];
  /** A smaller remark under the steps. */
  note?: Step;
  /** Only on this surface. */
  on?: Surface;
  /** Where "Try it now" leads (without the language on the website). */
  go?: Partial<Record<Surface, string>>;
  /** One sentence for the feature tip; only tasks worth suggesting have one. */
  tip?: Text;
};
export type Section = { id: string; icon: GuideIcon; title: Text; tasks: Task[]; on?: Surface };
export type GuideIcon = "info" | "book" | "headphones" | "clock" | "bell" | "compass" | "sun" | "beads" | "check" | "star" | "calendar" | "search" | "user" | "gear";

const s = (ar: string, en: string, on?: Surface): Step => (on ? { ar, en, on } : { ar, en });
const both = (path: string) => ({ web: path, app: path });

export const sections: Section[] = [
  {
    id: "start",
    icon: "info",
    title: { ar: "البداية", en: "Getting started" },
    tasks: [
      {
        id: "start.sections",
        title: { ar: "اعرف أين تجد كل شيء", en: "Find your way around" },
        steps: [
          s("في الأسفل خمسة تبويبات: {app.tabs.prayer} و{app.tabs.quran} و{app.tabs.listen} و{app.tabs.adhkar} و{app.tabs.more}.", "Five tabs at the bottom: {app.tabs.prayer}, {app.tabs.quran}, {app.tabs.listen}, {app.tabs.adhkar} and {app.tabs.more}.", "app"),
          s("في {app.tabs.more} تجد القبلة والسبحة والمتابعة والحديث والأسماء الحسنى والإعدادات.", "{app.tabs.more} holds the Qibla, tasbih, tracker, hadith, the Names of Allah and the settings.", "app"),
          s("كل الأقسام في الشريط أعلى الصفحة. على الهاتف اسحب الشريط لترى بقيتها.", "Every section is in the bar at the top. On a phone, swipe the bar to see the rest.", "web"),
        ],
      },
      {
        id: "start.help",
        title: { ar: "افتح الإرشادات في أي وقت", en: "Open the guide whenever you like" },
        steps: [
          s("اضغط علامة الاستفهام «؟» أعلى أي صفحة.", "Press the question mark “?” at the top of any page."),
          s("اختر ما تريد أن تفعله، فتظهر لك خطواته.", "Choose what you want to do, and its steps appear."),
        ],
      },
      {
        id: "start.place",
        title: { ar: "اختر مدينتك مرة واحدة", en: "Choose your city once" },
        steps: [
          s("افتح {nav.prayer}.", "Open {nav.prayer}."),
          s("اضغط {prayer.useLocation}، أو اكتب اسم مدينتك.", "Press {prayer.useLocation}, or type your city's name."),
        ],
        note: s("تُستخدم المدينة نفسها في القبلة أيضًا.", "The Qibla uses the same city."),
        go: { web: "/prayer-times", app: "/" },
      },
    ],
  },
  {
    id: "quran",
    icon: "book",
    title: { ar: "فهرس القرآن", en: "Quran index" },
    tasks: [
      {
        id: "quran.continue",
        title: { ar: "ارجع إلى حيث توقفت", en: "Return to where you stopped" },
        steps: [
          s("اضغط {app.reader.continue}.", "Press {app.reader.continue}.", "app"),
          s("في بطاقة القرآن بالصفحة الرئيسية اضغط {home.widgets.quranContinue}.", "On the home page, press {home.widgets.quranContinue} in the Quran card.", "web"),
        ],
        note: s("يُحفظ موضعك وحده أثناء القراءة.", "Your place is saved by itself as you read."),
        go: { web: "/", app: "/quran" },
      },
      {
        id: "quran.goto",
        title: { ar: "اذهب إلى سورة أو جزء أو صفحة", en: "Go to a surah, juz or page" },
        steps: [
          s("للصفحة: اكتب رقمها في {quran.goTo.label} ثم اضغط {quran.goTo.go}.", "For a page: type its number in {quran.goTo.label}, then press {quran.goTo.go}."),
          s("للجزء: اضغط {quran.byJuz}.", "For a juz: press {quran.byJuz}."),
          s("للسورة: اخترها من قائمة {quran.bySurah}.", "For a surah: pick it from the {quran.bySurah} list."),
        ],
        go: both("/quran"),
      },
      {
        id: "quran.search",
        title: { ar: "ابحث عن آية تتذكر كلمة منها", en: "Find an ayah from a word you remember" },
        steps: [
          s("اضغط {quran.search.open}.", "Press {quran.search.open}."),
          s("اكتب الكلمة كما تعرفها، دون تشكيل.", "Type the word as you know it, without diacritics."),
          s("اضغط النتيجة لتفتح الآية في المصحف.", "Press a result to open the ayah in the Mushaf."),
        ],
        go: both("/quran/search"),
        tip: { ar: "تتذكر كلمة من آية؟ اكتبها دون تشكيل وتجد موضعها في المصحف.", en: "Remember one word of an ayah? Type it without diacritics to find where it is." },
      },
      {
        id: "quran.bookmarks",
        title: { ar: "افتح الآيات التي وضعت عليها علامة", en: "Open the ayahs you bookmarked" },
        steps: [
          s("تجدها في هذه الصفحة تحت {app.reader.bookmarks}.", "They are on this page under {app.reader.bookmarks}.", "app"),
          s("سجّل الدخول، ثم افتح {nav.account} وانظر {account.bookmarksTitle}.", "Log in, then open {nav.account} and look under {account.bookmarksTitle}.", "web"),
        ],
        go: { web: "/account", app: "/quran" },
      },
    ],
  },
  {
    id: "reader",
    icon: "book",
    title: { ar: "القراءة في المصحف", en: "Reading the Mushaf" },
    tasks: [
      {
        id: "reader.one",
        title: { ar: "تتأكد من نطق كلمة أو تسمع آية وحدها", en: "Check how a word is read, or hear one ayah" },
        steps: [
          s("اضغط على الآية نفسها.", "Press the ayah itself."),
          s("اضغط {quran.reader.listenOnly}.", "Press {quran.reader.listenOnly}."),
          s("لتسمعها مرة أخرى كرّر الخطوتين.", "To hear it again, repeat both steps."),
        ],
        go: { web: "/quran/page/1", app: "/quran/read" },
        tip: { ar: "التبست عليك كلمة في المصحف؟ اضغط على الآية واسمعها وحدها.", en: "Unsure how a word is read? Press the ayah and hear it on its own." },
      },
      {
        id: "reader.memorise",
        title: { ar: "تحفظ آية أو مقطعًا بالتكرار", en: "Memorise an ayah or a passage by repetition" },
        steps: [
          s("اضغط على أول آية تريد حفظها.", "Press the first ayah you want to memorise."),
          s("اضغط {quran.reader.memorise}.", "Press {quran.reader.memorise}."),
          s("اكتب رقم الآية الأخيرة في {audio.to}، أو اتركه لتكرار آية واحدة.", "Type the last ayah's number in {audio.to}, or leave it to repeat one ayah."),
          s("اختر {audio.loops} ثم اضغط {audio.applyRange}.", "Choose {audio.loops}, then press {audio.applyRange}."),
        ],
        note: s("لإيقاف التكرار: إعدادات التلاوة في شريط التشغيل، ثم {audio.clearRange}.", "To stop repeating: recitation settings in the player bar, then {audio.clearRange}."),
        go: { web: "/quran/page/1", app: "/quran/read" },
        tip: { ar: "تريد أن تحفظ آية؟ اضغط عليها ثم «كرّر للحفظ»، واختر عدد المرات.", en: "Want to memorise an ayah? Press it, then “Repeat to memorise”, and choose how many times." },
      },
      {
        id: "reader.each",
        title: { ar: "تسمع كل آية أكثر من مرة قبل التي تليها", en: "Hear each ayah several times before the next" },
        steps: [
          s("اضغط على الآية ثم {quran.reader.listen}.", "Press the ayah, then {quran.reader.listen}."),
          s("في شريط التشغيل افتح {audio.settings}.", "In the player bar, open {audio.settings}."),
          s("اختر العدد من {audio.repeat}.", "Choose the number under {audio.repeat}."),
        ],
        go: { web: "/quran/page/1", app: "/quran/read" },
      },
      {
        id: "reader.tafsir",
        title: { ar: "تفهم معنى آية", en: "Understand an ayah" },
        steps: [
          s("اضغط على الآية.", "Press the ayah."),
          s("اضغط {quran.reader.tafsir}.", "Press {quran.reader.tafsir}.", "web"),
          s("شغّل {quran.notes.showTafsir} أو {quran.notes.showTranslation}، فيظهر النص تحتهما.", "Switch on {quran.notes.showTafsir} or {quran.notes.showTranslation}; the text appears below.", "app"),
        ],
        go: { web: "/quran/page/1", app: "/quran/read" },
        tip: { ar: "تفسير أي آية على بُعد ضغطة: اضغط على الآية في المصحف.", en: "The tafsir of any ayah is one press away: press the ayah in the Mushaf." },
      },
      {
        id: "reader.bookmark",
        title: { ar: "تضع علامة على آية لترجع إليها", en: "Bookmark an ayah to return to" },
        steps: [
          s("اضغط على الآية.", "Press the ayah."),
          s("اضغط {quran.reader.bookmark}.", "Press {quran.reader.bookmark}."),
          s("تجد علاماتك في تبويب {app.tabs.quran}.", "Your bookmarks are in the {app.tabs.quran} tab.", "app"),
          s("تجد علاماتك في {nav.account}. يلزم تسجيل الدخول.", "Your bookmarks are in {nav.account}. This needs an account.", "web"),
        ],
        go: { web: "/quran/page/1", app: "/quran/read" },
        tip: { ar: "مرّت بك آية تريد الرجوع إليها؟ اضغط عليها وضع علامة.", en: "Found an ayah you want to return to? Press it and bookmark it." },
      },
      {
        id: "reader.page",
        title: { ar: "تستمع والصفحة تتابع القارئ", en: "Listen while the page follows along" },
        steps: [
          s("اضغط {quran.listenPage} أعلى المصحف.", "Press {quran.listenPage} at the top of the Mushaf."),
          s("تُظلَّل الآية التي تُقرأ، وتُقلب الصفحة وحدها.", "The ayah being recited is tinted, and the page turns by itself."),
        ],
        note: s("لإيقاف ذلك: إعدادات التلاوة، ثم {audio.follow}.", "To switch this off: recitation settings, then {audio.follow}."),
        go: { web: "/quran/page/1", app: "/quran/read" },
      },
      {
        id: "reader.turn",
        title: { ar: "تقلب الصفحات", en: "Turn the pages" },
        steps: [
          s("اسحب الصفحة نحو اليمين لتنتقل إلى التالية، كالمصحف المطبوع.", "Swipe the page to the right for the next one, as in a printed Mushaf."),
          s("على الحاسوب استخدم سهمي لوحة المفاتيح: الأيسر للتالية والأيمن للسابقة.", "On a computer use the arrow keys: left for the next page, right for the previous.", "web"),
          s("أدر الهاتف بالعرض لترى صفحتين معًا.", "Turn the phone sideways to see two pages together.", "app"),
        ],
      },
      {
        id: "reader.read",
        title: { ar: "تحسب الصفحة من ختمتك", en: "Count a page towards your khatma" },
        steps: [
          s("بعد أن تقرأ الصفحة اضغط {tracker.pageRead} أسفلها.", "After reading the page, press {tracker.pageRead} below it."),
          s("ترى نسبة ما قرأته في {nav.tracker}.", "Your progress is in {nav.tracker}."),
        ],
        go: both("/tracker"),
      },
    ],
  },
  {
    id: "listen",
    icon: "headphones",
    title: { ar: "الاستماع", en: "Listening" },
    tasks: [
      {
        id: "listen.choose",
        title: { ar: "تسمع سورة بصوت قارئ تختاره", en: "Hear a surah by the reciter you choose" },
        steps: [
          s("اختر القارئ ثم السورة، أو السورة ثم القارئ.", "Choose the reciter then the surah, or the surah then the reciter."),
          s("اضغط زر التشغيل.", "Press play."),
        ],
        go: both("/listen"),
      },
      {
        id: "listen.reciter",
        title: { ar: "تغيّر القارئ أثناء التلاوة", en: "Change the reciter while listening" },
        steps: [
          s("في شريط التشغيل أسفل الشاشة افتح {audio.settings}.", "In the player bar at the bottom, open {audio.settings}."),
          s("اختر من {audio.reciter}، فتكمل التلاوة من الآية نفسها.", "Choose under {audio.reciter}; the recitation goes on from the same ayah."),
        ],
        tip: { ar: "يمكنك تغيير القارئ أثناء التلاوة دون أن تفقد موضعك.", en: "You can change the reciter while listening without losing your place." },
        go: both("/listen"),
      },
      {
        id: "listen.speed",
        on: "app",
        title: { ar: "تبطّئ التلاوة أو تسرّعها", en: "Slow the recitation down or speed it up" },
        steps: [
          s("في شريط التشغيل افتح {audio.settings}.", "In the player bar, open {audio.settings}."),
          s("اختر من {app.audio.speed}. طبقة الصوت لا تتغير.", "Choose under {app.audio.speed}. The pitch stays the same."),
        ],
        go: { app: "/listen" },
        tip: { ar: "تتعلم التلاوة؟ يمكنك إبطاء صوت القارئ من إعدادات التلاوة.", en: "Learning to recite? Slow the reciter down in the recitation settings." },
      },
      {
        id: "listen.download",
        on: "app",
        title: { ar: "تستمع دون إنترنت", en: "Listen with no connection" },
        steps: [
          s("افتح صفحة القارئ من {app.tabs.listen}.", "Open the reciter's page from {app.tabs.listen}."),
          s("اضغط سهم التنزيل بجانب السورة، أو نزّل المصحف كاملًا.", "Press the download arrow beside a surah, or download the whole Quran."),
        ],
        note: s("يُفضَّل الاتصال بشبكة Wi-Fi، لأن الملفات كبيرة.", "Wi-Fi is best, as the files are large."),
        go: { app: "/listen" },
        tip: { ar: "نزّل السور التي تحبها لتسمعها دون إنترنت.", en: "Download the surahs you love and hear them with no connection." },
      },
      {
        id: "listen.lock",
        title: { ar: "تكمل الاستماع والشاشة مقفلة", en: "Keep listening with the screen locked" },
        steps: [
          s("شغّل التلاوة ثم اقفل الشاشة. التحكم يظهر على شاشة القفل.", "Start the recitation and lock the screen. The controls show on the lock screen."),
          s("إن توقف الصوت عند القفل، افتح {audio.settings} وأوقف {audio.continuous}.", "If the sound stops when you lock it, open {audio.settings} and switch off {audio.continuous}.", "web"),
        ],
      },
      {
        id: "listen.next",
        title: { ar: "تنتقل التلاوة إلى السورة التالية", en: "Go on to the next surah" },
        steps: [s("افتح {audio.settings} من شريط التشغيل.", "Open {audio.settings} from the player bar."), s("شغّل {audio.continueNext}.", "Switch on {audio.continueNext}.")],
      },
      {
        id: "listen.resume",
        title: { ar: "تكمل من حيث توقفت", en: "Carry on where you stopped" },
        steps: [s("افتح {nav.listen} واضغط {audio.resume}.", "Open {nav.listen} and press {audio.resume}.")],
        go: both("/listen"),
      },
    ],
  },
  {
    id: "prayer",
    icon: "clock",
    title: { ar: "مواقيت الصلاة", en: "Prayer times" },
    tasks: [
      {
        id: "prayer.mosque",
        title: { ar: "المواقيت تختلف عن مسجدك", en: "The times differ from your mosque" },
        steps: [
          s("تأكد أولًا أن المدينة المكتوبة هي مدينتك.", "First check that the city shown is yours."),
          s("افتح {prayer.settings}.", "Open {prayer.settings}."),
          s("اختر {prayer.method} التي يتبعها مسجدك.", "Choose the {prayer.method} your mosque follows."),
          s("إن كان الفرق في العصر وحده، غيّر {prayer.madhab}.", "If only Asr differs, change {prayer.madhab}."),
        ],
        go: { web: "/prayer-times", app: "/prayer-settings" },
        tip: { ar: "المواقيت تختلف عن مسجدك؟ غيّر طريقة الحساب لتوافقه.", en: "Times differ from your mosque? Change the calculation method to match it." },
      },
      {
        id: "prayer.day",
        title: { ar: "تعرف مواقيت يوم آخر", en: "See another day's times" },
        steps: [
          s("اضغط السهمين بجانب التاريخ ليوم قبله أو بعده.", "Press the arrows beside the date for the day before or after."),
          s("اضغط التاريخ نفسه لتختار أي يوم.", "Press the date itself to pick any day.", "app"),
          s("اضغط رمز التقويم لتختار أي يوم.", "Press the calendar icon to pick any day.", "web"),
        ],
        go: { web: "/prayer-times", app: "/" },
      },
      {
        id: "prayer.mark",
        title: { ar: "تسجّل أنك صلّيت", en: "Record that you prayed" },
        steps: [
          s("اضغط الدائرة بجانب الصلاة بعد دخول وقتها.", "Press the circle beside the prayer once its time has begun."),
          s("ترى سجل أيامك في {nav.tracker}.", "See your days in {nav.tracker}."),
        ],
        go: { web: "/prayer-times", app: "/" },
        tip: { ar: "اضغط الدائرة بجانب كل صلاة لتسجّلها في متابعتك.", en: "Press the circle beside each prayer to record it in your tracker." },
      },
      {
        id: "prayer.travel",
        title: { ar: "تتغير المواقيت معك في السفر", en: "Have the times follow you when you travel" },
        steps: [
          s("اختر مكانك بزر {prayer.useLocation}.", "Choose your place with {prayer.useLocation}."),
          s("في {prayer.settings} شغّل {prayer.autoLocation}.", "In {prayer.settings}, switch on {prayer.autoLocation}."),
        ],
        go: { web: "/prayer-times", app: "/prayer-settings" },
      },
      {
        id: "prayer.alerts",
        on: "app",
        title: { ar: "تسمع الأذان في وقته", en: "Hear the adhan at its time" },
        steps: [s("اضغط {app.alerts.title} أسفل المواقيت.", "Press {app.alerts.title} below the times."), s("شغّل الصلوات التي تريد التنبيه لها.", "Switch on the prayers you want.")],
        go: { app: "/alerts" },
      },
    ],
  },
  {
    id: "alerts",
    icon: "bell",
    on: "app",
    title: { ar: "الأذان والتنبيهات", en: "Adhan and alerts" },
    tasks: [
      {
        id: "alerts.choose",
        title: { ar: "تختار الصلوات وصوت التنبيه", en: "Choose the prayers and the sound" },
        steps: [
          s("شغّل كل صلاة تريدها تحت {app.alerts.prayersLabel}.", "Switch on each prayer under {app.alerts.prayersLabel}."),
          s("اختر من {app.alerts.sound}: {app.alerts.soundAdhan} أو {app.alerts.soundOn} أو {app.alerts.soundOff}.", "Under {app.alerts.sound} choose {app.alerts.soundAdhan}, {app.alerts.soundOn} or {app.alerts.soundOff}."),
        ],
        go: { app: "/alerts" },
      },
      {
        id: "alerts.before",
        title: { ar: "تُنبَّه قبل الصلاة بدقائق", en: "Be reminded a few minutes before" },
        steps: [s("اختر المدة من {app.alerts.before}.", "Choose how long under {app.alerts.before}.")],
        go: { app: "/alerts" },
        tip: { ar: "تريد وقتًا للوضوء؟ اختر تذكيرًا قبل الصلاة بدقائق.", en: "Want time for wudu? Choose a reminder a few minutes before the prayer." },
      },
      {
        id: "alerts.muezzin",
        title: { ar: "تختار المؤذن", en: "Choose the muezzin" },
        steps: [s("اختر {app.alerts.soundAdhan} من {app.alerts.sound}.", "Choose {app.alerts.soundAdhan} under {app.alerts.sound}."), s("تحت {app.alerts.muezzinLabel} اضغط زر التشغيل لتسمع كل مؤذن، ثم اختر.", "Under {app.alerts.muezzinLabel}, press play to hear each one, then choose.")],
        go: { app: "/alerts" },
      },
      {
        id: "alerts.full",
        title: { ar: "يرنّ الأذان كاملًا حتى والهاتف صامت", en: "Ring the full adhan even on silent" },
        steps: [
          s("من {app.alerts.styleLabel} اختر {app.alerts.styleAlarm}.", "Under {app.alerts.styleLabel}, choose {app.alerts.styleAlarm}."),
          s("وافق على الإذن الذي يطلبه الهاتف.", "Allow the permission the phone asks for."),
        ],
        note: s("لا يظهر هذا الخيار إلا على الهواتف التي تدعمه.", "This choice only shows on phones that support it."),
        go: { app: "/alerts" },
      },
      {
        id: "alerts.missing",
        title: { ar: "التنبيه لا يصلك", en: "An alert does not arrive" },
        steps: [
          s("تأكد أن الصلاة مفعّلة في هذه الصفحة.", "Check the prayer is switched on here."),
          s("من إعدادات الهاتف اسمح لتذكير بالإشعارات.", "In the phone's settings, allow notifications for Tazkeer."),
          s("أوقف وضع التركيز أو توفير البطارية إن كان يمنعها.", "Turn off a focus mode or battery saver that blocks them."),
          s("افتح التطبيق كل بضعة أيام لتتجدد التنبيهات.", "Open the app every few days to renew the alerts."),
        ],
        note: s("الهاتف هو الذي يُظهر التنبيه، وقد يؤخره أحيانًا.", "The phone itself shows the alert and may sometimes delay it."),
        go: { app: "/alerts" },
      },
    ],
  },
  {
    id: "qibla",
    icon: "compass",
    title: { ar: "القبلة", en: "Qibla" },
    tasks: [
      {
        id: "qibla.use",
        title: { ar: "تجد القبلة ببوصلة الهاتف", en: "Find the Qibla with the phone's compass" },
        steps: [
          s("اضغط {qibla.compassActivate} إن ظهر الزر، ووافق على الإذن.", "Press {qibla.compassActivate} if it shows, and allow the permission."),
          s("ضع الهاتف مسطحًا على كفك.", "Hold the phone flat on your palm."),
          s("استدر كما يكتب لك، حتى تظهر {qibla.facing}.", "Turn as it tells you, until it says {qibla.facing}."),
        ],
        go: both("/qibla"),
      },
      {
        id: "qibla.steady",
        title: { ar: "السهم يتحرك ولا يثبت", en: "The arrow keeps moving" },
        steps: [
          s("ابتعد عن المعادن والأجهزة والحوامل المغناطيسية.", "Move away from metal, appliances and magnetic mounts."),
          s("حرّك الهاتف في الهواء على شكل الرقم 8 عدة مرات.", "Move the phone through the air in a figure 8 a few times."),
        ],
        go: both("/qibla"),
        tip: { ar: "سهم القبلة لا يثبت؟ حرّك الهاتف على شكل الرقم 8 بعيدًا عن المعادن.", en: "Qibla arrow unsteady? Move the phone in a figure 8, away from metal." },
      },
      {
        id: "qibla.degree",
        title: { ar: "جهازك بلا بوصلة", en: "Your device has no compass" },
        steps: [s("استخدم الدرجة المكتوبة تحت الرسم مع أي بوصلة: ابدأ من الشمال ودُر مع عقارب الساعة.", "Use the degree written under the dial with any compass: start at north and turn clockwise.")],
        go: both("/qibla"),
      },
    ],
  },
  {
    id: "adhkar",
    icon: "sun",
    title: { ar: "الأذكار", en: "Adhkar" },
    tasks: [
      {
        id: "adhkar.count",
        title: { ar: "تعدّ الذكر أثناء قراءته", en: "Count a dhikr as you read it" },
        steps: [
          s("اضغط العدّاد تحت الذكر مع كل مرة.", "Press the counter under the dhikr each time."),
          s("عند اكتمال العدد يظهر أنه تمّ.", "When the number is reached it shows as done."),
          s("إذا أخطأت العدّ، اضغط سهم الإعادة بجانب الذكر.", "If you miscount, press the reset arrow beside the dhikr."),
        ],
        go: { web: "/adhkar/morning", app: "/adhkar" },
      },
      {
        id: "adhkar.track",
        title: { ar: "تُسجَّل أذكارك وحدها", en: "Have your adhkar recorded by themselves" },
        steps: [
          s("أتمّ أذكار الصباح أو المساء حتى آخرها.", "Finish the morning or evening adhkar to the end."),
          s("تُسجَّل في {nav.tracker} دون أن تفعل شيئًا.", "They are recorded in {nav.tracker} without doing anything."),
        ],
        go: both("/tracker"),
      },
      {
        id: "adhkar.after",
        title: { ar: "تقرأ أذكار ما بعد الصلاة", en: "Read the adhkar after prayer" },
        steps: [s("افتح باب الأذكار بعد السلام من الصلاة.", "Open the chapter of adhkar after the prayer."), s("اختر الصلاة من {adhkar.prayerPicker}.", "Choose the prayer under {adhkar.prayerPicker}.")],
        go: both("/adhkar"),
        tip: { ar: "اختر الصلاة في أذكار ما بعد الصلاة، ويكون لكل صلاة عدّها.", en: "Choose the prayer in the after-prayer adhkar; each prayer keeps its own count." },
      },
      {
        id: "adhkar.find",
        title: { ar: "تبحث عن ذكر لموقف معيّن", en: "Find a dhikr for an occasion" },
        steps: [s("اكتب كلمة مثل: السفر أو النوم أو المطر في {adhkar.filterLabel}.", "Type a word such as travel, sleep or rain in {adhkar.filterLabel}.")],
        go: both("/adhkar"),
        tip: { ar: "على سفر أو نزل المطر؟ ابحث عن ذكر الموقف في أبواب الأذكار.", en: "Travelling, or is it raining? Search the chapters for the occasion." },
      },
      {
        id: "adhkar.reset",
        title: { ar: "تبدأ الباب من جديد", en: "Start a chapter again" },
        steps: [s("اضغط {adhkar.resetAll} داخل الباب.", "Press {adhkar.resetAll} in the chapter.")],
        note: s("العدّ يبدأ وحده من جديد كل يوم.", "The count starts again by itself each day."),
      },
    ],
  },
  {
    id: "tasbih",
    icon: "beads",
    title: { ar: "السبحة", en: "Tasbih" },
    tasks: [
      {
        id: "tasbih.count",
        title: { ar: "تعدّ التسبيح", en: "Count your tasbih" },
        steps: [
          s("اضغط الدائرة الكبيرة مع كل تسبيحة.", "Press the large circle each time."),
          s("على الحاسوب يمكنك الضغط على مفتاح المسافة.", "On a computer you can press the space bar.", "web"),
        ],
        go: both("/tasbih"),
      },
      {
        id: "tasbih.many",
        title: { ar: "تجعل لكل ذكر سبحة باسمه وهدفه", en: "Keep a named counter with its own target" },
        steps: [
          s("اضغط {tasbih.add}.", "Press {tasbih.add}."),
          s("اكتب {tasbih.label} واختر {tasbih.target}.", "Type the {tasbih.label} and choose the {tasbih.target}."),
          s("اضغط {tasbih.save}. تنتقل بين سبحاتك من أعلى الصفحة.", "Press {tasbih.save}. Switch between counters at the top."),
        ],
        go: both("/tasbih"),
        tip: { ar: "يمكنك أن تجعل لكل ذكر سبحة باسمه وهدفه.", en: "You can keep a separate counter for each dhikr, with its own name and target." },
      },
      {
        id: "tasbih.reset",
        title: { ar: "تصفّر عدّ اليوم ويبقى المجموع", en: "Reset today and keep the total" },
        steps: [s("اضغط {tasbih.resetToday}.", "Press {tasbih.resetToday}.")],
        go: both("/tasbih"),
      },
    ],
  },
  {
    id: "tracker",
    icon: "check",
    title: { ar: "المتابعة", en: "Tracker" },
    tasks: [
      {
        id: "tracker.past",
        title: { ar: "تسجّل يومًا نسيته", en: "Record a day you forgot" },
        steps: [s("اضغط السهم بجانب التاريخ لترجع إلى ذلك اليوم.", "Press the arrow beside the date to go back to that day."), s("ضع العلامات كما تريد.", "Mark what you did.")],
        go: both("/tracker"),
        tip: { ar: "نسيت تسجيل يوم؟ ارجع إليه بالسهم في صفحة المتابعة.", en: "Forgot to record a day? Go back to it with the arrow in the tracker." },
      },
      {
        id: "tracker.plan",
        title: { ar: "تختم القرآن في مدة تحددها", en: "Finish the Quran in a time you set" },
        steps: [
          s("في {tracker.planTitle} اختر عدد الأيام.", "Under {tracker.planTitle}, choose the number of days."),
          s("اضغط {tracker.planSet}، فيُحسب لك ورد كل يوم.", "Press {tracker.planSet}; a portion for each day is worked out."),
          s("ضع علامة {tracker.pageRead} أسفل كل صفحة تقرؤها.", "Mark {tracker.pageRead} under each page you read."),
          s("شغّل {app.khatmaReminder.label} إن أردت تنبيهًا يوميًا.", "Switch on {app.khatmaReminder.label} for a daily reminder.", "app"),
        ],
        note: s("إن فاتك يوم يُوزَّع الباقي على الأيام المتبقية، فلا يلزمك شيء.", "If you miss a day, the rest is spread over the days left; nothing to do."),
        go: both("/tracker"),
        tip: { ar: "تريد ختمة؟ حدّد المدة ويُحسب لك ورد كل يوم.", en: "Planning a khatma? Set the time and get a portion for each day." },
      },
      {
        id: "tracker.fast",
        title: { ar: "تتابع الصيام وأيام القضاء", en: "Keep track of fasting and days owed" },
        steps: [s("ضع علامة الصيام في قسم اليوم.", "Mark the fast in the day's section."), s("تحت {tracker.qadaTitle} اكتب عدد الأيام التي عليك، فينقص كلما سجّلت يومًا.", "Under {tracker.qadaTitle}, type the days you owe; the number goes down as you record them.")],
        go: both("/tracker"),
        tip: { ar: "عليك أيام قضاء؟ اكتب عددها في المتابعة لتعرف ما بقي.", en: "Fasting days to make up? Enter the number in the tracker to see what is left." },
      },
      {
        id: "tracker.time",
        title: { ar: "ترى أسبوعك أو شهرك", en: "See your week or month" },
        steps: [s("في {tracker.overTime} اختر {tracker.week} أو {tracker.month}.", "Under {tracker.overTime}, choose {tracker.week} or {tracker.month}.")],
        go: both("/tracker"),
      },
      {
        id: "tracker.keep",
        title: { ar: "لا يضيع سجلك إن غيّرت جهازك", en: "Keep your record if you change device" },
        steps: [s("سجّل الدخول أو أنشئ حسابًا مجانيًا، فيُحفظ السجل في حسابك.", "Log in or create a free account, and the record is kept in it.")],
        go: both("/account"),
      },
    ],
  },
  {
    id: "hadith",
    icon: "book",
    title: { ar: "الحديث", en: "Hadith" },
    tasks: [
      {
        id: "hadith.search",
        title: { ar: "تبحث عن حديث تتذكر كلمات منه", en: "Find a hadith from words you remember" },
        steps: [s("اضغط {hadith.search.open}.", "Press {hadith.search.open}."), s("اكتب الكلمات دون تشكيل، واختر كتابًا إن أردت.", "Type the words without diacritics, and choose a book if you like.")],
        go: both("/hadith/search"),
        tip: { ar: "ابحث في الكتب الستة بكلمة واحدة تتذكرها من الحديث.", en: "Search all six books with one word you remember from a hadith." },
      },
      {
        id: "hadith.number",
        title: { ar: "تذهب إلى حديث برقمه", en: "Go to a hadith by its number" },
        steps: [s("افتح الكتاب واكتب الرقم في {hadith.goTo}.", "Open the book and type the number in {hadith.goTo}.")],
        note: s("الأرقام هنا أرقام هذه النسخة، وقد تختلف عن الترقيم المشهور.", "These are the numbers in this edition; they may differ from the well-known numbering."),
        go: both("/hadith"),
      },
      {
        id: "hadith.read",
        title: { ar: "تعرف كم قرأت من كل كتاب", en: "See how much of each book you have read" },
        steps: [s("اضغط {hadith.read} بجانب كل حديث تقرؤه.", "Press {hadith.read} beside each hadith you read."), s("ترى النسبة في {nav.tracker}.", "Your progress is in {nav.tracker}.")],
        go: both("/hadith"),
      },
      {
        id: "hadith.share",
        title: { ar: "تنقل حديثًا أو ترسله", en: "Copy or send a hadith" },
        steps: [
          s("اضغط {hadith.copy} بجانب الحديث، ثم الصقه حيث تريد.", "Press {hadith.copy} beside the hadith, then paste it where you like.", "web"),
          s("اضغط {app.hadithPack.share} تحت الحديث.", "Press {app.hadithPack.share} under the hadith.", "app"),
        ],
        go: both("/hadith"),
      },
      {
        id: "hadith.download",
        on: "app",
        title: { ar: "تقرأ الكتب دون إنترنت", en: "Read the books with no connection" },
        steps: [s("شغّل {app.hadithPack.includeSearch} إن أردت البحث أيضًا.", "Switch on {app.hadithPack.includeSearch} if you want search too."), s("اضغط {app.hadithPack.download} تحت الكتاب.", "Press {app.hadithPack.download} under the book.")],
        go: { app: "/hadith" },
        tip: { ar: "نزّل كتاب حديث لتقرأه وتبحث فيه دون إنترنت.", en: "Download a hadith book to read and search it with no connection." },
      },
      {
        id: "hadith.translation",
        on: "app",
        title: { ar: "تعرض الترجمة الإنجليزية أو تخفيها", en: "Show or hide the English translation" },
        steps: [s("داخل الباب اضغط {app.hadithPack.showTranslation}.", "Inside a chapter, press {app.hadithPack.showTranslation}.")],
        go: { app: "/hadith" },
      },
    ],
  },
  {
    id: "names",
    icon: "star",
    title: { ar: "أسماء الله الحسنى", en: "The Names of Allah" },
    tasks: [
      {
        id: "names.open",
        title: { ar: "تقرأ معنى اسم ودليله", en: "Read a Name's meaning and evidence" },
        steps: [
          s("اضغط الاسم.", "Press the Name."),
          s("اضغط {names.openInQuran} تحت الآية لتراها في موضعها.", "Press {names.openInQuran} under an ayah to see it in its place."),
          s("انتقل بزرّي {names.next} و{names.prev}.", "Move with {names.next} and {names.prev}."),
        ],
        go: both("/names"),
      },
    ],
  },
  {
    id: "hijri",
    icon: "calendar",
    title: { ar: "التقويم الهجري", en: "Hijri calendar" },
    tasks: [
      {
        id: "hijri.adjust",
        title: { ar: "بدأ الشهر في بلدك في يوم مختلف", en: "The month began on another day in your country" },
        steps: [s("في {hijri.adjust.label} قدّم التاريخ أو أخّره يومًا أو يومين.", "Under {hijri.adjust.label}, move the date a day or two forward or back.")],
        note: s("يُطبَّق ذلك على كل التواريخ الهجرية.", "It applies to every Hijri date."),
        go: both("/hijri"),
        tip: { ar: "التاريخ الهجري لا يوافق بلدك؟ عدّله يومًا أو يومين من التقويم.", en: "Hijri date off from your country's? Adjust it by a day or two in the calendar." },
      },
      {
        id: "hijri.months",
        title: { ar: "تتصفح شهرًا آخر", en: "Look at another month" },
        steps: [s("اضغط السهمين بجانب اسم الشهر.", "Press the arrows beside the month's name."), s("للرجوع اضغط {hijri.page.backToday}.", "To return, press {hijri.page.backToday}.")],
        go: both("/hijri"),
      },
    ],
  },
  {
    id: "search",
    icon: "search",
    title: { ar: "البحث", en: "Search" },
    tasks: [
      {
        id: "search.all",
        title: { ar: "تبحث في كل الأقسام مرة واحدة", en: "Search every section at once" },
        steps: [
          s("اضغط العدسة أعلى الصفحة.", "Press the magnifier at the top of the page.", "web"),
          s("افتح {app.tabs.more} واضغط خانة البحث.", "Open {app.tabs.more} and press the search box.", "app"),
          s("اكتب الكلمة، فتظهر نتائج القرآن والحديث والأذكار والأسماء الحسنى.", "Type the word; results show from the Quran, hadith, adhkar and the Names of Allah."),
        ],
        go: both("/search"),
        tip: { ar: "كلمة واحدة تبحث في القرآن والحديث والأذكار معًا.", en: "One word searches the Quran, hadith and adhkar together." },
      },
    ],
  },
  {
    id: "account",
    icon: "user",
    title: { ar: "حسابك", en: "Your account" },
    tasks: [
      {
        id: "account.why",
        title: { ar: "تعرف فائدة الحساب", en: "What an account is for" },
        steps: [s("كل الأقسام تعمل دون حساب.", "Every section works without an account."), s("الحساب يحفظ علاماتك ومتابعتك وعدّاداتك، فتجدها على الموقع والتطبيق وأي جهاز.", "An account keeps your bookmarks, tracker and counters, so you find them on the website, the app and any device.")],
        go: both("/account"),
        tip: { ar: "بحساب مجاني تنتقل علاماتك ومتابعتك بين الموقع والتطبيق.", en: "With a free account your bookmarks and tracker follow you between the website and the app." },
      },
      {
        id: "account.mail",
        on: "web",
        title: { ar: "توقف رسائل التذكير أو تشغّلها", en: "Switch the reminder e-mails on or off" },
        steps: [s("سجّل الدخول وافتح {nav.account}.", "Log in and open {nav.account}."), s("غيّر الاختيار تحت {account.remindersTitle}.", "Change the choice under {account.remindersTitle}.")],
        go: { web: "/account" },
      },
    ],
  },
  {
    id: "settings",
    icon: "gear",
    title: { ar: "الإعدادات والهاتف", en: "Settings and your phone" },
    tasks: [
      {
        id: "settings.look",
        title: { ar: "تغيّر اللغة أو تستخدم المظهر الداكن", en: "Change the language or use the dark look" },
        steps: [
          s("افتح {app.settings} من {app.tabs.more}.", "Open {app.settings} from {app.tabs.more}.", "app"),
          s("اختر من {app.language} و{app.theme}.", "Choose under {app.language} and {app.theme}.", "app"),
          s("زرّا اللغة والمظهر أعلى كل صفحة.", "The language and appearance buttons are at the top of every page.", "web"),
        ],
        go: { app: "/settings" },
      },
      {
        id: "settings.widget",
        on: "app",
        title: { ar: "ترى الصلاة القادمة على شاشة هاتفك", en: "See the next prayer on your home screen" },
        steps: [
          s("اضغط مطولًا على مكان فارغ في شاشة الهاتف الرئيسية.", "Press and hold an empty spot on the phone's home screen."),
          s("افتح قائمة الودجات وابحث عن تذكير.", "Open the widget list and search for Tazkeer."),
          s("اختر {app.widgets.prayerName} أو {app.widgets.khatmaName}.", "Choose {app.widgets.prayerName} or {app.widgets.khatmaName}."),
        ],
        tip: { ar: "أضف ودجت تذكير لترى الصلاة القادمة دون فتح التطبيق.", en: "Add the Tazkeer widget to see the next prayer without opening the app." },
      },
      {
        id: "settings.shortcut",
        on: "app",
        title: { ar: "تفتح القبلة أو القراءة من أيقونة التطبيق", en: "Open the Qibla or your reading from the app icon" },
        steps: [s("اضغط مطولًا على أيقونة تذكير، ثم اختر.", "Press and hold the Tazkeer icon, then choose.")],
        tip: { ar: "اضغط مطولًا على أيقونة تذكير لتفتح القبلة أو تكمل القراءة مباشرة.", en: "Press and hold the Tazkeer icon to open the Qibla or carry on reading." },
      },
      {
        id: "settings.tips",
        title: { ar: "توقف ظهور الإرشادات وحدها", en: "Stop the guide appearing by itself" },
        steps: [s("اضغط «؟» ثم أوقف {guide.auto}.", "Press “?”, then switch off {guide.auto}.")],
        note: s("يبقى زر «؟» يعمل دائمًا.", "The “?” button always keeps working."),
      },
    ],
  },
];
