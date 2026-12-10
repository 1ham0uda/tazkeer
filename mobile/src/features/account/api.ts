// Calls to the Tazkeer website's API from the app. Requests say they come
// from the app (no Origin, app client header) and carry the session token as
// a bearer token; no cookies are used.
import { SITE } from "@/lib/site";
import { markExpired, sessionToken } from "./session";

export type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; error: string };
const TIMEOUT_MS = 15_000;

export async function api<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { "x-tazkeer-client": "app", accept: "application/json" };
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const token = opts.auth === false ? null : sessionToken();
  if (token) headers.authorization = `Bearer ${token}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${SITE}${path}`, { method: opts.method ?? "GET", headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body), signal: ctrl.signal, credentials: "omit" });
  } catch {
    return { ok: false, status: 0, error: "network" };
  } finally {
    clearTimeout(timer);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.ok) {
    if (token) markExpired(false);
    return { ok: true, status: res.status, data: data as T };
  }
  if (res.status === 401 && token) markExpired(true);
  const code = (data as { error?: unknown } | null)?.error;
  return { ok: false, status: res.status, error: typeof code === "string" ? code : res.status >= 500 ? "server" : "network" };
}
