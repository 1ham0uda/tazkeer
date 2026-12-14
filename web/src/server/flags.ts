import { defaultFlags, flagForPath, isFlagId, maintenanceAllows, type FlagId } from "@/features/admin/flags";
import { logAudit } from "./audit";
import { db } from "./db";

/**
 * Feature flags and maintenance mode, read from `site_flags` (migration 010).
 *
 * The rows only ever hold the values that differ from `defaultFlags()`, and
 * every reader goes through a short in-process cache: the proxy checks the
 * flags on each page request, so a database round trip per request would be
 * the wrong cost. If the database cannot answer in time the flags fail open
 * (defaults) — a broken connection must not take the whole site down.
 */
const TTL_MS = 10_000;
const READ_TIMEOUT_MS = 2_000;

let cache: { at: number; flags: Record<FlagId, boolean> } | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      const timer = setTimeout(() => reject(new Error("flags read timed out")), ms);
      // Never keep the process alive just for this timer.
      (timer as unknown as { unref?: () => void }).unref?.();
    }),
  ]);
}

/** The current flags, merged over the defaults. Never throws. */
export async function getFlags(): Promise<Record<FlagId, boolean>> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache.flags;
  try {
    const pool = await db();
    const { rows } = await withTimeout(
      pool.query<{ flag: string; value: boolean }>("select flag, value from site_flags"),
      READ_TIMEOUT_MS,
    );
    const flags = defaultFlags();
    for (const row of rows) if (isFlagId(row.flag)) flags[row.flag] = row.value;
    cache = { at: now, flags };
    return flags;
  } catch {
    // Fail open: the last known flags, or the defaults when there are none.
    return cache?.flags ?? defaultFlags();
  }
}

/** Drops the cache so the next read sees a change made by any code path. */
export function invalidateFlags(): void {
  cache = null;
}

/** Writes one flag, records it in the audit log and refreshes the cache. */
export async function setFlag(flag: FlagId, value: boolean, actor: string): Promise<void> {
  const pool = await db();
  await pool.query(
    `insert into site_flags (flag, value, updated_by) values ($1, $2, $3)
     on conflict (flag) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
    [flag, value, actor],
  );
  invalidateFlags();
  await logAudit(actor, "flag_set", flag, value ? "on" : "off");
}

/**
 * What an API request may do right now, or null when it may proceed.
 * Admin endpoints, signing out and the beacon stay reachable in maintenance;
 * a switched-off feature answers 404 exactly like a path that does not exist.
 */
export async function apiAccess(pathname: string): Promise<{ status: number; code: string } | null> {
  const flags = await getFlags();
  if (flags.maintenance && !maintenanceAllows(pathname)) return { status: 503, code: "maintenance" };
  const flag = flagForPath(pathname);
  if (flag && !flags[flag]) return { status: 404, code: "not_found" };
  return null;
}
