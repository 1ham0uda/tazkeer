import "server-only";
import { randomUUID } from "node:crypto";
import type { Announcement, AnnouncementInput } from "@/features/admin/announcement";
import { logAudit } from "./audit";
import { db } from "./db";

/** The owner's e-mail switches and the announcement (ADR 0026), one row each in `admin_settings`. */
export type AdminSettings = { alerts: boolean; weekly: boolean; announcement: Announcement | null };
export type MailSwitch = "alerts" | "weekly";

export async function adminSettings(): Promise<AdminSettings> {
  const { rows } = await (await db()).query<{ key: string; value: unknown }>("select key, value from admin_settings");
  const by = new Map(rows.map((r) => [r.key, r.value]));
  return { alerts: by.get("alerts") !== false, weekly: by.get("weekly") !== false, announcement: (by.get("announcement") as Announcement | undefined) ?? null };
}

async function save(key: string, value: unknown, actor: string): Promise<void> {
  await (await db()).query(
    `insert into admin_settings (key, value, updated_by) values ($1, $2::jsonb, $3)
     on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
    [key, JSON.stringify(value), actor],
  );
}

export async function setMailSwitch(key: MailSwitch, value: boolean, actor: string): Promise<void> {
  await save(key, value, actor);
  await logAudit(actor, "mail_set", key, value ? "on" : "off");
}

/** A new text gets a new id, so people who closed the previous one see it. */
export async function setAnnouncement(input: AnnouncementInput | null, actor: string): Promise<void> {
  if (input) await save("announcement", { id: randomUUID().slice(0, 8), ...input }, actor);
  else await (await db()).query("delete from admin_settings where key = 'announcement'");
  cache = null;
  await logAudit(actor, input ? "announce_set" : "announce_clear", null, input ? input.ar || input.en : null);
}

const TTL_MS = 30_000;
let cache: { at: number; value: Announcement | null } | null = null;

/** For visitors: every page asks once, so the database is asked at most twice a minute. */
export async function currentAnnouncement(): Promise<Announcement | null> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const value = await adminSettings().then((s) => s.announcement, () => cache?.value ?? null);
  cache = { at: Date.now(), value };
  return value;
}
