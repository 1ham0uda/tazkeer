/**
 * Starts the hourly reminder pass (ADR 0017) and the owner's watch pass every
 * 15 minutes (ADR 0026) in the production server. Each calls an internal route in this same process with a key that exists only
 * in memory. Set TAZKEER_REMINDERS=off to stop it, or =on to run it locally.
 */
import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const setting = process.env.TAZKEER_REMINDERS;
  if (setting === "off" || (process.env.NODE_ENV !== "production" && setting !== "on")) return;
  const key = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
  process.env.TAZKEER_CRON_KEY = key;
  const port = process.env.PORT || "3000";
  const run = () =>
    fetch(`http://127.0.0.1:${port}/api/reminders/run`, { method: "POST", headers: { "x-tazkeer-cron": key }, signal: AbortSignal.timeout(10 * 60_000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`status ${r.status}`))))
      .then((r: { sent: number }) => r.sent && console.info(`reminders sent: ${r.sent}`))
      .catch((err: Error) => console.error("reminder pass failed:", err.message));
  setTimeout(run, 2 * 60_000).unref?.();
  setInterval(run, 60 * 60_000).unref?.();
  const watch = () =>
    fetch(`http://127.0.0.1:${port}/api/internal/watch`, { method: "POST", headers: { "x-tazkeer-cron": key }, signal: AbortSignal.timeout(5 * 60_000) })
      .then((r) => (r.ok ? undefined : Promise.reject(new Error(`status ${r.status}`))))
      .catch((err: Error) => console.error("watch pass failed:", err.message));
  setTimeout(watch, 3 * 60_000).unref?.();
  setInterval(watch, 15 * 60_000).unref?.();
}

/**
 * Server errors go to the admin counters (ADR 0025): path and message only,
 * de-duplicated per day. Awaited, so nothing is lost on shutdown.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { recordError } = await import("./server/telemetry");
  recordError("server", request.path, err instanceof Error ? err.message : String(err));
};
