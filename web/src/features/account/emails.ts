/**
 * The account emails (ADR 0014). Pure functions so they can be tested without sending.
 *
 * The secret is a 6-digit code written in the message, never part of a link:
 * Brevo rewrites links through its click-tracking domain, so the button only
 * opens the page where the code is typed.
 */
import type { Locale } from "@/i18n/config";

export type EmailPurpose = "verify" | "reset";

export const CODE_MINUTES: Record<EmailPurpose, number> = { verify: 48 * 60, reset: 30 };
/** Wrong guesses allowed for one code before it is deleted. */
export const MAX_ATTEMPTS = 5;

/** Turns what was typed (Arabic-Indic or Persian digits, spaces, dashes) into six ASCII digits, or null. */
export function normalizeCode(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const ascii = value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]/g, "");
  return /^[0-9]{6}$/.test(ascii) ? ascii : null;
}

export const emailPage = (base: string, locale: Locale, purpose: EmailPurpose) => `${base}/${locale}/account/${purpose}`;

const COPY = {
  ar: {
    brand: "تذكير",
    verify: {
      subject: "رمز تأكيد بريدك في تذكير",
      preview: "استخدم هذا الرمز لتأكيد بريدك.",
      title: "تأكيد البريد الإلكتروني",
      intro: "أهلًا {name}، شكرًا لإنشائك حسابًا على تذكير. اكتب هذا الرمز في صفحة تأكيد البريد:",
      button: "افتح صفحة التأكيد",
      expiry: "الرمز صالح لمدة ٤٨ ساعة.",
      ignore: "إن لم تنشئ حسابًا على تذكير فتجاهل هذه الرسالة.",
    },
    reset: {
      subject: "رمز إعادة تعيين كلمة المرور في تذكير",
      preview: "استخدم هذا الرمز لاختيار كلمة مرور جديدة.",
      title: "إعادة تعيين كلمة المرور",
      intro: "أهلًا {name}، طُلبت إعادة تعيين كلمة المرور لحسابك على تذكير. اكتب هذا الرمز في صفحة كلمة المرور الجديدة:",
      button: "افتح صفحة كلمة المرور",
      expiry: "الرمز صالح لمدة ٣٠ دقيقة ويُستخدم مرة واحدة.",
      ignore: "إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن تتغير كلمة المرور. لا تُعطِ هذا الرمز لأحد.",
    },
    codeLabel: "رمز التحقق",
    footer: "رسالة تلقائية من tazkeer.app، فلا ترد عليها.",
    contact: "تواصل معنا",
  },
  en: {
    brand: "Tazkeer",
    verify: {
      subject: "Your Tazkeer email confirmation code",
      preview: "Use this code to confirm your email.",
      title: "Confirm your email",
      intro: "Hello {name}, thank you for creating a Tazkeer account. Enter this code on the email confirmation page:",
      button: "Open the confirmation page",
      expiry: "The code works for 48 hours.",
      ignore: "If you did not create a Tazkeer account, ignore this email.",
    },
    reset: {
      subject: "Your Tazkeer password reset code",
      preview: "Use this code to choose a new password.",
      title: "Reset your password",
      intro: "Hello {name}, someone asked to reset the password of your Tazkeer account. Enter this code on the new password page:",
      button: "Open the password page",
      expiry: "The code works once, for 30 minutes.",
      ignore: "If you did not ask for this, ignore this email; your password will not change. Never share this code.",
    },
    codeLabel: "Verification code",
    footer: "Automatic message from tazkeer.app; replies are not read.",
    contact: "Contact us",
  },
} as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Warm Archive light theme (design/identity, web/src/styles/tokens.css).
const C = { page: "#F3EDE7", surface: "#FFFCF8", subtle: "#E8DDD4", ink: "#30252D", ink2: "#503C4B", plum: "#503C4B", onPlum: "#F3EDE7", clay: "#BD9278", border: "#D6C7BE" };

export function accountEmail(opts: { locale: Locale; purpose: EmailPurpose; name: string; code: string; base: string }) {
  const c = COPY[opts.locale];
  const p = c[opts.purpose];
  const page = emailPage(opts.base, opts.locale, opts.purpose);
  const contact = `${opts.base}/${opts.locale}/contact`;
  const intro = p.intro.replace("{name}", opts.name);
  const rtl = opts.locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "Tahoma,'Segoe UI',Arial,sans-serif" : "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

  const text = [p.title, "", intro, "", `${c.codeLabel}: ${opts.code}`, "", `${p.button}: ${page}`, "", p.expiry, p.ignore, "", "— ", c.footer, `${c.contact}: ${contact}`].join("\n");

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
<tr><td style="padding:28px 28px 8px;">
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.4;color:${C.ink};">${esc(p.title)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.8;color:${C.ink2};">${esc(intro)}</p>
</td></tr>
<tr><td align="center" style="padding:0 28px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background:${C.subtle};border:1px solid ${C.border};border-radius:10px;">
<tr><td align="center" style="padding:14px 28px 6px;font-size:13px;color:${C.ink2};">${esc(c.codeLabel)}</td></tr>
<tr><td align="center" dir="ltr" style="padding:0 28px 16px;font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;font-size:34px;font-weight:bold;letter-spacing:8px;color:${C.ink};">${esc(opts.code)}</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:24px 28px 8px;">
<a href="${esc(page)}" style="display:inline-block;background:${C.plum};color:${C.onPlum};text-decoration:none;font-size:16px;font-weight:bold;padding:13px 26px;border-radius:8px;">${esc(p.button)}</a>
</td></tr>
<tr><td style="padding:16px 28px 28px;">
<p style="margin:0 0 6px;font-size:14px;line-height:1.7;color:${C.ink2};">${esc(p.expiry)}</p>
<p style="margin:0;font-size:14px;line-height:1.7;color:${C.ink2};">${esc(p.ignore)}</p>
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
