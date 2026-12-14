import type { Metadata } from "next";
import { locales, type Locale } from "@/i18n/config";

export const SITE = "https://tazkeer.app";

/** Fills {name} placeholders. */
export const fillSeo = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

/**
 * Title, description, canonical address and the Arabic/English alternates
 * for one page. `path` is the address after the locale ("" for the home page,
 * "/quran/page/2" otherwise), without a query string: every variant of a page
 * (for example ?from=… on the contact page) points to the same canonical one.
 * `absolute` keeps the title as written instead of adding " — Tazkeer".
 */
export function seo(locale: Locale, path: string, title: string, description: string, opts: { absolute?: boolean; noindex?: boolean } = {}): Metadata {
  const url = (l: Locale) => `/${l}${path}`;
  return {
    title: opts.absolute ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url(locale),
      languages: { ...Object.fromEntries(locales.map((l) => [l, url(l)])), "x-default": url("ar") },
    },
    openGraph: { title, description, url: url(locale) },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
