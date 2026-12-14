import { isFlagId } from "@/features/admin/flags";
import { withAdmin } from "@/server/contact";
import { error, json, readJson } from "@/server/http";
import { getFlags, setFlag } from "@/server/flags";

/** The current switches. Admins only; everyone else gets 404. */
export const GET = withAdmin(async () => json({ flags: await getFlags() }));

/** Turns one switch on or off: `{ flag: "quran", value: false }`. */
export const PATCH = withAdmin(async (request, user) => {
  const body = await readJson(request);
  if (!isFlagId(body?.flag) || typeof body?.value !== "boolean") return error("invalid_flag", 400);
  await setFlag(body.flag, body.value, user.id);
  return json({ flags: await getFlags() });
});
