import { withUser } from "@/server/guard";
import { json } from "@/server/http";

export const GET = withUser(async (_request, user) => json({ email: user.email, displayName: user.displayName }));
