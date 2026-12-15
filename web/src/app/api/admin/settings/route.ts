import { parseAnnouncement } from "@/features/admin/announcement";
import { adminSettings, setAnnouncement, setMailSwitch } from "@/server/admin-settings";
import { withAdmin } from "@/server/contact";
import { error, json, rateLimited, readJson } from "@/server/http";
import { sendTest } from "@/server/watch";

/** The owner's settings (ADR 0026). Admins only; everyone else gets 404. */
export const GET = withAdmin(async () => json(await adminSettings()));

/** `{ key: "alerts" | "weekly", value }` turns one kind of e-mail on or off. */
export const PATCH = withAdmin(async (request, user) => {
  const body = await readJson(request);
  if ((body?.key !== "alerts" && body?.key !== "weekly") || typeof body?.value !== "boolean") return error("invalid_data", 400);
  await setMailSwitch(body.key, body.value, user.id);
  return json(await adminSettings());
});

/** Publishes the announcement to every visitor. */
export const PUT = withAdmin(async (request, user) => {
  const parsed = parseAnnouncement(await readJson(request));
  if (!parsed.ok) return error(`invalid_${parsed.error}`, 400);
  await setAnnouncement(parsed.value, user.id);
  return json(await adminSettings());
});

/** Takes the announcement down. */
export const DELETE = withAdmin(async (_request, user) => {
  await setAnnouncement(null, user.id);
  return json(await adminSettings());
});

/** `{ test: "alerts" | "weekly" }` sends one sample to the administrator who asked, and nobody else. */
export const POST = withAdmin(async (request, user) => {
  const body = await readJson(request);
  if (body?.test !== "alerts" && body?.test !== "weekly") return error("invalid_data", 400);
  if (rateLimited(`admin-test:${user.id}`, 6, 60 * 60_000)) return error("rate_limited", 429);
  return (await sendTest(body.test, user.email)) ? json({ ok: true }) : error("mail", 502);
});
