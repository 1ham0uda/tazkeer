/** Shared by the contact form, the account inbox and the admin page (ADR 0013). */

export const CONTACT_KINDS = ["content", "bug", "suggestion", "question", "other"] as const;
export type ContactKind = (typeof CONTACT_KINDS)[number];

export const CONTACT_STATUSES = ["new", "open", "closed"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const MAX_BODY = 5000;
/** Closed tickets are deleted this many days after they were closed. */
export const RETENTION_DAYS = 365;

export const isKind = (v: unknown): v is ContactKind => typeof v === "string" && (CONTACT_KINDS as readonly string[]).includes(v);
export const isStatus = (v: unknown): v is ContactStatus => typeof v === "string" && (CONTACT_STATUSES as readonly string[]).includes(v);

/** A same-site path the message is about, e.g. "/ar/adhkar/morning#d12". Anything else is dropped. */
export function safePagePath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (v.length < 2 || v.length > 300) return null;
  if (!/^\/(ar|en)(\/|$|#|\?)/.test(v)) return null;
  if (v.startsWith("//") || v.includes("\\") || /[\s<>"'`]/.test(v)) return null;
  return v;
}

export type Reply = { author: "team" | "user"; body: string; createdAt: string };

/** One ticket as the account owner sees it. */
export type MyMessage = {
  id: string;
  kind: ContactKind;
  body: string;
  page: string | null;
  status: ContactStatus;
  unread: boolean;
  createdAt: string;
  replies: Reply[];
};

/** One ticket as the admin sees it. */
export type AdminMessage = MyMessage & {
  email: string | null;
  name: string | null;
  account: { email: string; displayName: string } | null;
  locale: "ar" | "en";
  updatedAt: string;
};
