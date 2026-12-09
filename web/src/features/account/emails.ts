/** The account emails (ADR 0014). Pure functions so they can be tested without sending. */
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

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Warm Archive light theme (design/identity, web/src/styles/tokens.css).
const C = { page: "#F3EDE7", surface: "#FFFCF8", ink: "#30252D", ink2: "#503C4B", plum: "#503C4B", onPlum: "#F3EDE7", clay: "#BD9278", border: "#D6C7BE" };

export function accountEmail(opts: { locale: Locale; purpose: EmailPurpose; name: string; link: string; base: string }) {
  const c = COPY[opts.locale];
  const p = c[opts.purpose];
  const contact = `${opts.base}/${opts.locale}/contact`;
  const intro = p.intro.replace("{name}", opts.name);
  const rtl = opts.locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "Tahoma,'Segoe UI',Arial,sans-serif" : "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

  const text = [p.title, "", intro, "", opts.link, "", p.expiry, p.ignore, "", "— ", c.footer, `${c.contact}: ${contact}`].join("\n");

  const html = `<!doctype html>
<html lang="${opts.locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(p.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(p.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${dir}" style="max-width:520px;background:${C.surface};border:1px solid ${C.border};border-radius:12px;font-family:${font};color:${C.ink};text-align:${align};">
<tr><td style="background:${C.plum};border-radius:11px 11px 0 0;padding:20px 28px;">
<span style="font-size:24px;font-weight:bold;color:${C.onPlum};">${esc(c.brand)}</span>
</td></tr>
<tr><td style="height:4px;background:${C.clay};font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 4px;">
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.4;color:${C.ink};">${esc(p.title)}</h1>
<p style="margin:0;font-size:16px;line-height:1.8;color:${C.ink2};">${esc(intro)}</p>
</td></tr>
<tr><td align="center" style="padding:24px 28px;">
<a href="${esc(opts.link)}" style="display:inline-block;background:${C.plum};color:${C.onPlum};text-decoration:none;font-size:17px;font-weight:bold;padding:14px 30px;border-radius:8px;">${esc(p.button)}</a>
</td></tr>
<tr><td style="padding:0 28px 24px;">
<p style="margin:0 0 6px;font-size:14px;line-height:1.7;color:${C.ink2};">${esc(p.expiry)}</p>
<p style="margin:0 0 16px;font-size:14px;line-height:1.7;color:${C.ink2};">${esc(p.ignore)}</p>
<p style="margin:0 0 4px;font-size:12px;line-height:1.6;color:${C.ink2};">${esc(c.fallback)}</p>
<p dir="ltr" style="margin:0;font-size:12px;line-height:1.6;color:${C.ink2};word-break:break-all;text-align:left;">${esc(opts.link)}</p>
</td></tr>
<tr><td style="border-top:1px solid ${C.border};padding:16px 28px;font-size:12px;line-height:1.7;color:${C.ink2};">
${esc(c.footer)} · <a href="${esc(contact)}" style="color:${C.plum};">${esc(c.contact)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  return { subject: p.subject, text, html };
}
