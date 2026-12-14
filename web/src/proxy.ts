import { NextResponse, type NextRequest } from "next/server";
import { blockedPageHtml, flagForPath, maintenanceAllows } from "@/features/admin/flags";
import { getFlags } from "@/server/flags";
import { isLocale, negotiateLocale } from "@/i18n/config";

/** The full response for a path that is closed: no assets, no scripts, no cache. */
function blocked(status: 404 | 503): NextResponse {
  return new NextResponse(blockedPageHtml(status), {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * Runs before every page request (Next.js Proxy, Node runtime):
 * 1. maintenance mode closes the site except the admin page and its endpoints;
 * 2. a switched-off feature answers 404 exactly like a missing path;
 * 3. locale-less paths still redirect to /ar/... or /en/... using the
 *    browser's language preference only — no geolocation or IP lookup.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  const flags = await getFlags();
  if (flags.maintenance && !maintenanceAllows(pathname)) return blocked(503);
  const flag = flagForPath(pathname);
  if (flag && !flags[flag]) return blocked(404);

  if (isLocale(first)) return NextResponse.next();

  const locale = negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api/|_next|images|favicon\\.ico|icon\\.svg|robots\\.txt|sitemap\\.xml|.*\\.[a-zA-Z0-9]+$).*)"],
};
