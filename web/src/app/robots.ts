import type { MetadataRoute } from "next";

// Pre-launch: block all crawling. Indexing is opened per page only after the
// web-use rights and scholarly gates in docs/08_PUBLIC_WEB_PLAN.md pass.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
