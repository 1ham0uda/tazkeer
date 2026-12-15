/** E-mails to the site's owner (ADR 0026): faults, recoveries and the weekly numbers. In Arabic, as the owner asked. */
import { renderEmail } from "@/features/email/layout";

const nf = new Intl.NumberFormat("ar");
const footer = "رسالة تلقائية لمسؤولي tazkeer.app. يمكنك إيقافها من لوحة التحكم ← التحكم.";

function mail(p: { subject: string; title: string; preview: string; paragraphs: string[]; notes?: string[]; href: string }) {
  const button = { label: "افتح لوحة التحكم", href: p.href };
  const notes = p.notes ?? [];
  return {
    subject: p.subject,
    text: [p.title, "", ...p.paragraphs, "", ...notes, "", `${button.label}: ${button.href}`, "", footer].join("\n"),
    html: renderEmail({ locale: "ar", subject: p.subject, preview: p.preview, title: p.title, paragraphs: p.paragraphs, button, notes, footer, footerLinks: [] }),
  };
}

/** `open` are faults seen twice in a row; `fixed` are the ones that were reported before and are gone. */
export function alertEmail(o: { open: string[]; fixed: string[]; reminder?: boolean; test?: boolean; base: string }) {
  const bad = o.open.length > 0;
  const title = o.test ? "تجربة: هكذا يصلك التنبيه" : bad ? (o.reminder ? "ما زالت هناك مشكلة في الموقع" : "مشكلة في الموقع تحتاج انتباهك") : "رجع كل شيء للعمل";
  const paragraphs = [...o.open.map((s) => `• ${s}`), ...o.fixed.map((s) => `✓ رجع للعمل: ${s}`)];
  return mail({
    subject: `تذكير — ${o.test ? "تجربة التنبيه" : bad ? `مشكلة: ${o.open[0]}` : "رجع كل شيء للعمل"}`,
    title,
    preview: paragraphs[0] ?? title,
    paragraphs,
    notes: bad && !o.test ? ["نفحص الموقع كل ١٥ دقيقة، وسنخبرك عندما يرجع للعمل."] : [],
    href: `${o.base}/ar/admin#performance`,
  });
}

export type WeeklyNumbers = {
  web: number;
  app: number;
  /** The seven days before, or null when they were not all measured. */
  previous: number | null;
  signups: number;
  users: number;
  features: { name: string; n: number }[];
  plays: number;
  topReciter: string | null;
  errors: number;
  newMessages: number;
  diskFull: number | null;
};

export function weeklyEmail(w: WeeklyNumbers, o: { base: string; from: string; to: string; test?: boolean }) {
  const total = w.web + w.app;
  const change = w.previous ? Math.round(((total - w.previous) / w.previous) * 100) : null;
  const paragraphs = [
    `• الزيارات: ${nf.format(total)}${w.app ? ` (الموقع ${nf.format(w.web)}، والتطبيق ${nf.format(w.app)})` : ""}${change === null ? "" : `، ${change === 0 ? "مثل" : change > 0 ? `أعلى بنسبة ${nf.format(change)}٪ من` : `أقل بنسبة ${nf.format(-change)}٪ من`} الأسبوع السابق`}`,
    `• الحسابات الجديدة: ${nf.format(w.signups)}، والإجمالي ${nf.format(w.users)}`,
    ...(w.features.length ? [`• الأكثر استخدامًا: ${w.features.map((f) => `${f.name} (${nf.format(f.n)})`).join("، ")}`] : []),
    `• الآيات التي شُغّلت: ${nf.format(w.plays)}${w.topReciter ? `، وأكثر قارئ تشغيلًا: ${w.topReciter}` : ""}`,
    `• الأعطال المسجّلة: ${nf.format(w.errors)}`,
    `• رسائل لم تُقرأ: ${nf.format(w.newMessages)}`,
    ...(w.diskFull === null ? [] : [`• امتلاء قرص الخادم: ${nf.format(Math.round(w.diskFull * 100))}٪`]),
  ];
  return mail({
    subject: `تذكير — ${o.test ? "تجربة " : ""}تقرير الأسبوع: ${nf.format(total)} زيارة`,
    title: `تقرير الأسبوع من ${o.from} إلى ${o.to}`,
    preview: `${nf.format(total)} زيارة، و${nf.format(w.signups)} حساب جديد`,
    paragraphs,
    notes: ["الزيارات عدد صفحات مفتوحة، وليست عدد أشخاص."],
    href: `${o.base}/ar/admin#usage`,
  });
}
