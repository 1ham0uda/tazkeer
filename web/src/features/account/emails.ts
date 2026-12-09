/** Text of the account emails (ADR 0014). Pure functions so they can be tested without sending. */
import type { Locale } from "@/i18n/config";

export type EmailPurpose = "verify" | "reset";

export const TOKEN_HOURS: Record<EmailPurpose, number> = { verify: 48, reset: 1 };

/** The token goes after "#" so it is never sent to the server in a page request, kept in logs, or passed on as a referrer. */
export function emailLink(base: string, locale: Locale, purpose: EmailPurpose, token: string): string {
  return `${base}/${locale}/account/${purpose === "verify" ? "verify" : "reset"}#token=${encodeURIComponent(token)}`;
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const COPY = {
  ar: {
    verify: {
      subject: "أكّد بريدك في تذكير",
      intro: "أهلًا {name}،\nاضغط الرابط التالي لتأكيد بريدك الإلكتروني في حسابك على تذكير:",
      button: "تأكيد البريد",
      outro: "الرابط صالح لمدة ٤٨ ساعة. إن لم تنشئ حسابًا على تذكير فتجاهل هذه الرسالة.",
    },
    reset: {
      subject: "إعادة تعيين كلمة المرور في تذكير",
      intro: "أهلًا {name}،\nطلب أحدٌ إعادة تعيين كلمة المرور لحسابك على تذكير. اضغط الرابط التالي لاختيار كلمة مرور جديدة:",
      button: "اختيار كلمة مرور جديدة",
      outro: "الرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة. إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة المرور.",
    },
    footer: "هذه رسالة تلقائية من tazkeer.app، فلا ترد عليها. للتواصل معنا: {contact}",
  },
  en: {
    verify: {
      subject: "Confirm your email for Tazkeer",
      intro: "Hello {name},\nOpen the link below to confirm the email address of your Tazkeer account:",
      button: "Confirm email",
      outro: "The link works for 48 hours. If you did not create a Tazkeer account, ignore this email.",
    },
    reset: {
      subject: "Reset your Tazkeer password",
      intro: "Hello {name},\nSomeone asked to reset the password of your Tazkeer account. Open the link below to choose a new password:",
      button: "Choose a new password",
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
  const dir = opts.locale === "ar" ? "rtl" : "ltr";
  const para = (s: string) => `<p style="margin:0 0 16px">${escapeHtml(s).replace(/\n/g, "<br>")}</p>`;
  const html =
    `<!doctype html><html lang="${opts.locale}" dir="${dir}"><body style="margin:0;padding:24px;background:#F3EDE7;color:#30252D;font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.7">` +
    `<div style="max-width:520px;margin:0 auto;background:#fffdf8;border:1px solid #BD9278;border-radius:8px;padding:24px" dir="${dir}">` +
    para(intro) +
    `<p style="margin:0 0 16px"><a href="${escapeHtml(opts.link)}" style="display:inline-block;background:#503C4B;color:#F3EDE7;text-decoration:none;padding:10px 18px;border-radius:6px">${escapeHtml(p.button)}</a></p>` +
    `<p style="margin:0 0 16px;font-size:13px;color:#6b6152;word-break:break-all" dir="ltr">${escapeHtml(opts.link)}</p>` +
    para(p.outro) +
    `<p style="margin:16px 0 0;font-size:13px;color:#6b6152">${escapeHtml(footer)}</p>` +
    `</div></body></html>`;
  return { subject: p.subject, text, html };
}
