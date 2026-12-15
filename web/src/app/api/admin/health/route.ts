import { withAdmin } from "@/server/contact";
import { health } from "@/server/health";
import { json } from "@/server/http";

/** Which parts of the site answer right now; `?fresh=1` checks again. Admins only; everyone else gets 404. */
export const GET = withAdmin(async (request) => json(await health(new URL(request.url).searchParams.has("fresh"))));
