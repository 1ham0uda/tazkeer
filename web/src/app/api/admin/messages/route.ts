import { isStatus } from "@/features/contact/definitions";
import { adminList, withAdmin } from "@/server/contact";
import { json } from "@/server/http";

/** Inbox for the admin page. `?status=new|open|closed`, or every ticket. */
export const GET = withAdmin(async (request) => {
  const status = new URL(request.url).searchParams.get("status");
  return json(await adminList(isStatus(status) ? status : null));
});
