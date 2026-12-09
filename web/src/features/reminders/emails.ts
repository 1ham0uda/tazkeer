/**
 * Reminder email text (ADR 0017). Gentle wording on purpose: no guilt, fear,
 * shame or streak pressure (AGENTS.md §8). No religious text is quoted.
 */
import { renderEmail } from "@/features/email/layout";
import type { Locale } from "@/i18n/config";
import type { Reminder } from "./rules";

/** Arabic counted noun for days: 3–10 take the plural, 11 and above the singular accusative. */
const arDays = (n: number, f: string) => `${f} ${n >= 3 && n <= 10 ? "أيام" : "يومًا"}`;

export function reminderEmail(opts: { locale: Locale; reminder: Reminder; name: string; base: string; unsubscribe: string }) {
  const { locale, reminder: r, name, base } = opts;
  const ar = locale === "ar";
  const nf = new Intl.NumberFormat(locale);
  const tracker = `${base}/${locale}/tracker`;
  const account = `${base}/${locale}/account`;

  let subject: string, preview: string, title: string, paragraphs: string[], button: string, notes: string[];
  if (r.kind === "khatma_missed") {
    subject = ar ? "وِرد ختمتك اليوم" : "Today's portion of your khatma";
    title = ar ? "نكمل الختمة؟" : "Shall we continue the khatma?";
    preview = ar ? `وِردك اليوم: ${nf.format(r.todayTarget)}` : `Today's portion: ${nf.format(r.todayTarget)} pages`;
    paragraphs = ar
      ? [
          `أهلًا ${name}، لم تُسجَّل قراءة أمس في خطة ختمتك. لا بأس، وزّعنا الصفحات الباقية على الأيام المتبقية.`,
          `وِردك اليوم: ${nf.format(r.todayTarget)} — الصفحات الباقية: ${nf.format(r.pagesLeft)} — الأيام الباقية: ${nf.format(r.daysLeft)}.`,
        ]
      : [
          `Hello ${name}, no reading was recorded yesterday in your khatma plan. That is fine: the pages left are now spread over the days left.`,
          `Today's portion: ${nf.format(r.todayTarget)} pages, with ${nf.format(r.pagesLeft)} pages and ${nf.format(r.daysLeft)} days left.`,
        ];
    button = ar ? "افتح خطة الختمة" : "Open the khatma plan";
    notes = ar
      ? ["إن كنت قرأت ولم تسجّل، فسجّل الصفحات في المتابعة. ويمكنك تغيير مدة الخطة في أي وقت."]
      : ["If you read but did not record it, mark the pages in the tracker. You can change the plan's length at any time."];
  } else {
    subject = ar ? "متابعة صلاتك في تذكير" : "Your prayer tracker on Tazkeer";
    title = ar ? "المتابعة في انتظارك" : "Your tracker is here when you need it";
    preview = ar ? "تذكير لطيف بمتابعة الصلاة." : "A gentle reminder about the prayer tracker.";
    paragraphs = ar
      ? [`أهلًا ${name}، لم تُسجَّل صلوات في متابعتك منذ ${arDays(r.days, nf.format(r.days))}. إن كانت المتابعة تعينك، فهي في انتظارك متى شئت.`]
      : [`Hello ${name}, no prayers have been recorded in your tracker for ${nf.format(r.days)} days. If the tracker helps you, it is here whenever you want it.`];
    button = ar ? "افتح المتابعة" : "Open the tracker";
    notes = ar ? ["التسجيل اختياري تمامًا، وهذه رسالة واحدة فقط لهذه المدة."] : ["Recording is entirely optional, and this is the only email about this gap."];
  }

  const stop = ar ? "إيقاف رسائل التذكير" : "Stop reminder emails";
  const settings = ar ? "إعدادات الحساب" : "Account settings";
  const footer = ar ? "رسالة تلقائية من tazkeer.app، فلا ترد عليها." : "Automatic message from tazkeer.app; replies are not read.";
  const text = [title, "", ...paragraphs, "", `${button}: ${tracker}`, "", ...notes, "", "— ", footer, `${stop}: ${opts.unsubscribe}`, `${settings}: ${account}`].join("\n");
  const html = renderEmail({
    locale,
    subject,
    preview,
    title,
    paragraphs,
    button: { label: button, href: tracker },
    notes,
    footer,
    footerLinks: [
      { label: stop, href: opts.unsubscribe },
      { label: settings, href: account },
    ],
  });
  return { subject, text, html };
}
