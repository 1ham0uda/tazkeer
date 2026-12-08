import { withErrors } from "@/server/guard";
import { json } from "@/server/http";
import { endSession } from "@/server/session";

export const POST = withErrors(async () => {
  await endSession();
  return json({ ok: true });
});
