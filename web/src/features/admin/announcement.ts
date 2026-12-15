/** The message an administrator shows above the site (ADR 0026). Pure rules, shared by the form, the API and the bar. */
export const MAX_ANNOUNCEMENT = 200;

export type Announcement = {
  id: string;
  ar: string;
  en: string;
  /** A page of this site ("/quran") or an https address. */
  href: string | null;
  /** Last day it shows, as YYYY-MM-DD in Cairo time; null until it is taken down. */
  until: string | null;
};
export type AnnouncementInput = Omit<Announcement, "id">;

const line = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F]+/g, " ").trim() : "");

export function parseAnnouncement(v: Record<string, unknown> | null): { ok: true; value: AnnouncementInput } | { ok: false; error: "text" | "href" | "until" } {
  const ar = line(v?.ar);
  const en = line(v?.en);
  if ((!ar && !en) || ar.length > MAX_ANNOUNCEMENT || en.length > MAX_ANNOUNCEMENT) return { ok: false, error: "text" };
  const href = line(v?.href);
  if (href && !/^\/(?!\/)[^\s\\]{0,300}$/.test(href) && !(/^https:\/\/[^\s]{3,300}$/.test(href) && URL.canParse(href))) return { ok: false, error: "href" };
  const until = line(v?.until);
  if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || Number.isNaN(Date.parse(until)))) return { ok: false, error: "until" };
  return { ok: true, value: { ar, en, href: href || null, until: until || null } };
}

const cairoDay = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(now);

/** What a visitor of one language sees, or null: no text in that language, or its last day has passed. */
export function shownAnnouncement(a: Announcement | null, locale: "ar" | "en", now = new Date()): { id: string; text: string; href: string | null } | null {
  if (!a || !a[locale] || (a.until && cairoDay(now) > a.until)) return null;
  const local = a.href?.startsWith("/") && !/^\/(ar|en)(\/|$)/.test(a.href);
  return { id: a.id, text: a[locale], href: local ? `/${locale}${a.href === "/" ? "" : a.href}` : a.href };
}
