import "server-only";
import { MAX_BODY, RETENTION_DAYS, isKind, safePagePath, type AdminMessage, type ContactKind, type MyMessage, type Reply } from "@/features/contact/definitions";
import { db } from "./db";
import { error, sameOrigin } from "./http";
import { currentUser, type SessionUser } from "./session";
import { recordApi, recordError } from "./telemetry";
import { normalizeEmail, normalizeName } from "./validate";

export type ContactInput = {
  kind: ContactKind;
  body: string;
  email: string | null;
  name: string | null;
  page: string | null;
  locale: "ar" | "en";
};

/** Message text: trimmed, line endings unified, control characters other than newline/tab removed. */
export function cleanBody(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const body = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").trim();
  return body.length >= 1 && body.length <= MAX_BODY ? body : null;
}

export function parseContact(v: Record<string, unknown> | null): { ok: true; value: ContactInput } | { ok: false; error: string } {
  if (!v) return { ok: false, error: "invalid" };
  if (!isKind(v.kind)) return { ok: false, error: "invalid_kind" };
  const body = cleanBody(v.body);
  if (!body) return { ok: false, error: "invalid_body" };
  let email: string | null = null;
  if (typeof v.email === "string" && v.email.trim() !== "") {
    email = normalizeEmail(v.email);
    if (!email) return { ok: false, error: "invalid_email" };
  }
  const name = typeof v.name === "string" && v.name.trim() !== "" ? normalizeName(v.name) : null;
  return {
    ok: true,
    value: { kind: v.kind, body, email, name, page: safePagePath(v.page), locale: v.locale === "en" ? "en" : "ar" },
  };
}

/** Admin accounts are named by email in the server environment (TAZKEER_ADMIN_EMAILS, comma-separated). */
export function adminEmails(env: string | undefined = process.env.TAZKEER_ADMIN_EMAILS): Set<string> {
  return new Set(
    (env ?? "")
      .split(",")
      .map((e) => normalizeEmail(e))
      .filter((e): e is string => e !== null),
  );
}

export const isAdmin = (user: SessionUser | null): boolean => !!user && adminEmails().has(user.email);

/** Wraps an admin route. Anyone else gets 404, so the route does not reveal that it exists. */
export function withAdmin(handler: (request: Request, user: SessionUser, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>) {
  return async (request: Request, ctx: { params: Promise<Record<string, string>> }): Promise<Response> => {
    const t0 = Date.now();
    const track = (res: Response): Response => {
      recordApi(new URL(request.url).pathname, res.status, Date.now() - t0);
      return res;
    };
    if (request.method !== "GET" && !sameOrigin(request)) return track(error("origin", 403));
    try {
      const user = await currentUser();
      if (!isAdmin(user)) return track(error("not_found", 404));
      return track(await handler(request, user as SessionUser, ctx));
    } catch (err) {
      console.error("admin api error", (err as Error).message);
      recordError("server", new URL(request.url).pathname, (err as Error).message);
      return track(error("server", 500));
    }
  };
}

export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);

type Row = {
  id: string;
  kind: ContactKind;
  body: string;
  page: string | null;
  status: MyMessage["status"];
  user_unread: boolean;
  created_at: Date;
  updated_at: Date;
  email: string | null;
  name: string | null;
  locale: "ar" | "en";
  account_email: string | null;
  account_name: string | null;
};

async function repliesFor(ids: string[]): Promise<Map<string, Reply[]>> {
  const map = new Map<string, Reply[]>();
  if (ids.length === 0) return map;
  const { rows } = await (await db()).query<{ message_id: string; author: Reply["author"]; body: string; created_at: Date }>(
    "select message_id, author, body, created_at from contact_replies where message_id = any($1::uuid[]) order by created_at",
    [ids],
  );
  for (const r of rows) {
    const list = map.get(r.message_id) ?? [];
    list.push({ author: r.author, body: r.body, createdAt: r.created_at.toISOString() });
    map.set(r.message_id, list);
  }
  return map;
}

const toMine = (r: Row, replies: Reply[]): MyMessage => ({
  id: r.id,
  kind: r.kind,
  body: r.body,
  page: r.page,
  status: r.status,
  unread: r.user_unread,
  createdAt: r.created_at.toISOString(),
  replies,
});

export async function messagesOf(userId: string): Promise<MyMessage[]> {
  const { rows } = await (await db()).query<Row>(
    "select * from contact_messages where user_id = $1 order by updated_at desc limit 100",
    [userId],
  );
  const replies = await repliesFor(rows.map((r) => r.id));
  return rows.map((r) => toMine(r, replies.get(r.id) ?? []));
}

/** Deletes tickets closed longer ago than the retention period (ADR 0013). */
export async function purgeExpired(): Promise<void> {
  await (await db()).query("delete from contact_messages where status = 'closed' and closed_at < now() - make_interval(days => $1)", [RETENTION_DAYS]);
}

export async function adminList(status: string | null): Promise<{ messages: AdminMessage[]; counts: Record<string, number> }> {
  await purgeExpired();
  const pool = await db();
  const { rows } = await pool.query<Row>(
    `select m.*, u.email as account_email, u.display_name as account_name
       from contact_messages m left join users u on u.id = m.user_id
      where ($1::text is null or m.status = $1)
      order by (m.status = 'new') desc, m.updated_at desc
      limit 200`,
    [status],
  );
  const counts = Object.fromEntries(
    (await pool.query<{ status: string; n: number }>("select status, count(*)::int n from contact_messages group by status")).rows.map((r) => [r.status, r.n]),
  );
  const replies = await repliesFor(rows.map((r) => r.id));
  return {
    counts,
    messages: rows.map((r) => ({
      ...toMine(r, replies.get(r.id) ?? []),
      email: r.email,
      name: r.name,
      account: r.account_email ? { email: r.account_email, displayName: r.account_name ?? "" } : null,
      locale: r.locale,
      updatedAt: r.updated_at.toISOString(),
    })),
  };
}
