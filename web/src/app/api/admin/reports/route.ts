import { parseReportQuery } from "@/features/telemetry/reports";
import { adminReport } from "@/server/admin-reports";
import { withAdmin } from "@/server/contact";
import { error, json } from "@/server/http";

/** One admin report at a time (ADR 0025): `?kind=pages|trend|api|errors|features|listening&range=7|30|90`. */
export const GET = withAdmin(async (request) => {
  const url = new URL(request.url);
  const query = parseReportQuery(url.searchParams.get("kind"), url.searchParams.get("range"));
  if (!query) return error("invalid_query", 400);
  return json({ kind: query.kind, range: query.range, data: await adminReport(query.kind, query.range) });
});
