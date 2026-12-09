/** Text of the account emails (ADR 0014). Pure functions so they can be tested without sending. */
import type { Locale } from "@/i18n/config";

export type EmailPurpose = "verify" | "reset";

export const TOKEN_HOURS: Record<EmailPurpose, number> = { verify: 48, reset: 1 };

/** The token goes after "#" so it is never sent to the server in a page request, kept in logs, or passed on as a referrer. */
export function emailLink(base: string, locale: Locale, purpose: EmailPurpose, token: string): string {
  return `${base}/${locale}/account/${purpose === "verify" ? "verify" : "reset"}#token=${encodeURIComponent(token)}`;
}

const COPY = {
  ar: {
    verify: {
      subject: "أكّد بريدك في تذكير",
      intro: "أهلًا {name}،\nاضغط الرابط التالي لتأكيد بريدك الإلكتروني في حسابك على تذكير:",
      outro: "الرابط صالح لمدة ٤٨ ساعة. إن لم تنشئ حسابًا على تذكير فتجاهل هذه الرسالة.",
    },
    reset: {
      subject: "إعادة تعيين كلمة المرور في تذكير",
      intro: "أهلًا {name}،\nطلب أحدٌ إعادة تعيين كلمة المرور لحسابك على تذكير. اضغط الرابط التالي لاختيار كلمة مرور جديدة:",
      outro: "الرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة. إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة المرور.",
    },
    footer: "هذه رسالة تلقائية من tazkeer.app، فلا ترد عليها. للتواصل معنا: {contact}",
  },
  en: {
    verify: {
      subject: "Confirm your email for Tazkeer",
      intro: "Hello {name},\nOpen the link below to confirm the email address of your Tazkeer account:",
      outro: "The link works for 48 hours. If you did not create a Tazkeer account, ignore this email.",
    },
    reset: {
      subject: "Reset your Tazkeer password",
      intro: "Hello {name},\nSomeone asked to reset the password of your Tazkeer account. Open the link below to choose a new password:",
      outro: "The link works once, for one hour. If you did not ask for this, ignore this email; your password will not change.",
    },
    footer: "This is an automatic message from tazkeer.app; replies are not read. To contact us: {contact}",
  },
} as const;

export function accountEmail(opts: { locale: Locale; purpose: EmailPurpose; name: string; link: string; base: string }) {
  const c = COPY[opts.locale];
  const p = c[opts.purpose];
  const contact = `${opts.base}/${opts.locale}/contact`;
  const intro = p.intro.replace("{name}", opts.name);
  const footer = c.footer.replace("{contact}", contact);
  const text = `${intro}\n\n${opts.link}\n\n${p.outro}\n\n— \n${footer}`;
  return { subject: p.subject, text };
}
