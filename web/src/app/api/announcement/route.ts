import { shownAnnouncement } from "@/features/admin/announcement";
import { currentAnnouncement } from "@/server/admin-settings";

/** The announcement a visitor should see now, if any (ADR 0026). Public, and the same for everyone. */
export async function GET(request: Request): Promise<Response> {
  const locale = new URL(request.url).searchParams.get("locale") === "en" ? "en" : "ar";
  const announcement = shownAnnouncement(await currentAnnouncement(), locale);
  return Response.json({ announcement }, { headers: { "cache-control": "public, max-age=60" } });
}
