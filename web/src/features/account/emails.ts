/** The account emails (ADR 0014). Pure functions so they can be tested without sending. */
import { renderEmail } from "@/features/email/layout";
import type { Locale } from "@/i18n/config";

export type EmailPurpose = "verify" | "reset";

export const TOKEN_HOURS: Record<EmailPurpose, number> = { verify: 48, reset: 1 };

/** The token goes after "#" so the browser never sends it to our server in a page request, logs or referrers. */
export function emailLink(base: string, locale: Locale, purpose: EmailPurpose, token: string): string {
  return `${base}/${locale}/account/${purpose}#token=${encodeURIComponent(token)}`;
}

const COPY = {
  ar: {
    brand: "تذكير",
    verify: {
      subject: "أكّد بريدك في تذكير",
      preview: "اضغط الزر لتأكيد بريدك.",
      title: "تأكيد البريد الإلكتروني",
      intro: "أهلًا {name}، شكرًا لإنشائك حسابًا على تذكير. اضغط الزر لتأكيد أن هذا البريد لك:",
      button: "تأكيد البريد",
      expiry: "الرابط صالح لمدة ٤٨ ساعة.",
      ignore: "إن لم تنشئ حسابًا على تذكير فتجاهل هذه الرسالة.",
    },
    reset: {
      subject: "إعادة تعيين كلمة المرور في تذكير",
      preview: "اضغط الزر لاختيار كلمة مرور جديدة.",
      title: "إعادة تعيين كلمة المرور",
      intro: "أهلًا {name}، طُلبت إعادة تعيين كلمة المرور لحسابك على تذكير. اضغط الزر لاختيار كلمة مرور جديدة:",
      button: "اختيار كلمة مرور جديدة",
      expiry: "الرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة.",
      ignore: "إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة المرور. لا تُرسل هذا الرابط لأحد.",
    },
    fallback: "إن لم يعمل الزر فانسخ هذا الرابط وافتحه في المتصفح:",
    footer: "رسالة تلقائية من tazkeer.app، فلا ترد عليها.",
    contact: "تواصل معنا",
  },
  en: {
    brand: "Tazkeer",
    verify: {
      subject: "Confirm your email for Tazkeer",
      preview: "Press the button to confirm your email.",
      title: "Confirm your email",
      intro: "Hello {name}, thank you for creating a Tazkeer account. Press the button to confirm this address is yours:",
      button: "Confirm email",
      expiry: "The link works for 48 hours.",
      ignore: "If you did not create a Tazkeer account, ignore this email.",
    },
    reset: {
      subject: "Reset your Tazkeer password",
      preview: "Press the button to choose a new password.",
      title: "Reset your password",
      intro: "Hello {name}, someone asked to reset the password of your Tazkeer account. Press the button to choose a new password:",
      button: "Choose a new password",
      expiry: "The link works once, for one hour.",
      ignore: "If you did not ask for this, ignore this email; your password will not change. Never forward this link.",
    },
    fallback: "If the button does not work, copy this link into your browser:",
    footer: "Automatic message from tazkeer.app; replies are not read.",
    contact: "Contact us",
  },
} as const;

export function accountEmail(opts: { locale: Locale; purpose: EmailPurpose; name: string; link: string; base: string }) {
  const c = COPY[opts.locale];
  const p = c[opts.purpose];
  const contact = `${opts.base}/${opts.locale}/contact`;
  const intro = p.intro.replace("{name}", opts.name);
  const text = [p.title, "", intro, "", opts.link, "", p.expiry, p.ignore, "", "— ", c.footer, `${c.contact}: ${contact}`].join("\n");
  const html = renderEmail({
    locale: opts.locale,
    subject: p.subject,
    preview: p.preview,
    title: p.title,
    paragraphs: [intro],
    button: { label: p.button, href: opts.link },
    notes: [p.expiry, p.ignore],
    fallback: c.fallback,
    footer: c.footer,
    footerLinks: [{ label: c.contact, href: contact }],
  });
  return { subject: p.subject, text, html };
}
