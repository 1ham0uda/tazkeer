import "server-only";
import { timingSafeEqual } from "node:crypto";

/** True only for calls from src/instrumentation.ts: the key is random per process start and never leaves it. */
export function isCronCall(request: Request): boolean {
  const key = process.env.TAZKEER_CRON_KEY ?? "";
  const given = request.headers.get("x-tazkeer-cron") ?? "";
  return key !== "" && given.length === key.length && timingSafeEqual(Buffer.from(given), Buffer.from(key));
}
