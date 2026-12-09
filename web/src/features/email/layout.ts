/** Shared HTML layout for every Tazkeer email (account links and reminders). Pure, so it can be tested. */
import type { Locale } from "@/i18n/config";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Warm Archive light theme (design/identity, web/src/styles/tokens.css).
const C = { page: "#F3EDE7", surface: "#FFFCF8", ink: "#30252D", ink2: "#503C4B", plum: "#503C4B", onPlum: "#F3EDE7", clay: "#BD9278", border: "#D6C7BE" };

export type EmailParts = {
  locale: Locale;
  subject: string;
  preview: string;
  title: string;
  paragraphs: string[];
  button: { label: string; href: string };
  notes: string[];
  /** Shows the button's address as text under the notes, for mail apps that block buttons. */
  fallback?: string;
  footer: string;
  footerLinks: { label: string; href: string }[];
};

export function renderEmail(p: EmailParts): string {
  const rtl = p.locale === "ar";
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "Tahoma,'Segoe UI',Arial,sans-serif" : "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
  const brand = rtl ? "تذكير" : "Tazkeer";
  const para = (s: string, size: number, last: boolean) => `<p style="margin:0 0 ${last ? 0 : 12}px;font-size:${size}px;line-height:1.8;color:${C.ink2};">${esc(s)}</p>`;
  const links = p.footerLinks.map((l) => `<a href="${esc(l.href)}" style="color:${C.plum};">${esc(l.label)}</a>`).join(" · ");
  return `<!doctype html>
<html lang="${p.locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(p.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(p.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${dir}" style="max-width:520px;background:${C.surface};border:1px solid ${C.border};border-radius:12px;font-family:${font};color:${C.ink};text-align:${align};">
<tr><td style="background:${C.plum};border-radius:11px 11px 0 0;padding:20px 28px;">
<span style="font-size:24px;font-weight:bold;color:${C.onPlum};">${esc(brand)}</span>
</td></tr>
<tr><td style="height:4px;background:${C.clay};font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 4px;">
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.4;color:${C.ink};">${esc(p.title)}</h1>
${p.paragraphs.map((s, i) => para(s, 16, i === p.paragraphs.length - 1)).join("\n")}
</td></tr>
<tr><td align="center" style="padding:24px 28px;">
<a href="${esc(p.button.href)}" style="display:inline-block;background:${C.plum};color:${C.onPlum};text-decoration:none;font-size:17px;font-weight:bold;padding:14px 30px;border-radius:8px;">${esc(p.button.label)}</a>
</td></tr>
<tr><td style="padding:0 28px 24px;">
${p.notes.map((s) => `<p style="margin:0 0 6px;font-size:14px;line-height:1.7;color:${C.ink2};">${esc(s)}</p>`).join("\n")}
${
  p.fallback
    ? `<p style="margin:10px 0 4px;font-size:12px;line-height:1.6;color:${C.ink2};">${esc(p.fallback)}</p>
<p dir="ltr" style="margin:0;font-size:12px;line-height:1.6;color:${C.ink2};word-break:break-all;text-align:left;">${esc(p.button.href)}</p>`
    : ""
}
</td></tr>
<tr><td style="border-top:1px solid ${C.border};padding:16px 28px;font-size:12px;line-height:1.7;color:${C.ink2};">
${esc(p.footer)}${links ? ` · ${links}` : ""}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
