import type { MetadataRoute } from "next";
import { isReviewEdition } from "@/lib/edition";

/** Public site open to search engines by owner decision (ADR 0016); the password-protected review copy never is. */
export default function robots(): MetadataRoute.Robots {
  if (isReviewEdition) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/ar/account", "/en/account", "/ar/admin", "/en/admin", "/ar/search", "/en/search", "/ar/quran/search", "/en/quran/search", "/ar/hadith/search", "/en/hadith/search"],
      },
    ],
    sitemap: "https://tazkeer.app/sitemap.xml",
    host: "https://tazkeer.app",
  };
}
