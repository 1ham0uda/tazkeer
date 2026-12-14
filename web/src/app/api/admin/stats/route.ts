import { adminStats } from "@/server/admin-stats";
import { withAdmin } from "@/server/contact";
import { json } from "@/server/http";

/** Live status for the admin page (ADR 0025). Admins only; everyone else gets 404. */
export const GET = withAdmin(async () => json(await adminStats()));
