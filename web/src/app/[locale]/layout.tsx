import { AudioDock } from "@/features/audio/AudioDock";
import { AnnouncementBar } from "@/features/admin/AnnouncementBar";
import { StoreButtons } from "@/features/home/StoreButtons";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { GuideHost } from "@/features/guide/GuideHost";
import { Beacon } from "@/features/telemetry/Beacon";
import { TrackerSync } from "@/features/tracker/TrackerSync";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { isReviewEdition } from "@/lib/edition";
import { isLocale, localeDirection, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { getFlags } from "@/server/flags";
import { themeBootScript } from "@/lib/theme";
import { SITE } from "@/lib/seo";
import "@/styles/tokens.css";
import "@/styles/globals.css";

type Params = Promise<{ locale: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}


export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    title: { default: t.meta.title, template: `%s — ${t.meta.siteName}` },
    description: t.meta.description,
    metadataBase: new URL("https://tazkeer.app"),
    // Each page sets its own canonical address and Arabic/English alternates (lib/seo.ts); /sitemap.xml lists them too.
    openGraph: { siteName: t.meta.siteName, locale: locale === "ar" ? "ar_AR" : "en_US", type: "website" },
    // Open to search engines by owner decision (ADR 0016); the review copy stays out.
    robots: isReviewEdition ? { index: false, follow: false, nocache: true } : { index: true, follow: true },
  };
}

function siteJsonLd(locale: string) {
  const org = { "@type": "Organization", "@id": `${SITE}/#org`, name: "Tazkeer", alternateName: "تذكير", url: SITE, logo: `${SITE}/apple-icon.png` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        name: locale === "ar" ? "تذكير" : "Tazkeer",
        alternateName: locale === "ar" ? "Tazkeer" : "تذكير",
        url: `${SITE}/${locale}`,
        inLanguage: locale,
        publisher: { "@id": `${SITE}/#org` },
      },
    ],
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const surahNames = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];
  const flags = await getFlags();

  return (
    <html lang={locale} dir={localeDirection[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        {/* Structured data: the site, its name in both languages and its publisher (logo for search results). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(locale)) }}
        />
        <a className="skip-link" href="#main">
          {t.a11y.skipToContent}
        </a>
        {isReviewEdition && (
          <p className="review-banner" role="note">
            {t.review.banner}
          </p>
        )}
        <AnnouncementBar locale={locale} t={t.announcement} />
        <SiteHeader locale={locale} t={t} />
        <TrackerSync />
        <Beacon locale={locale} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        {flags.listen && <AudioDock locale={locale} t={t.audio} surahNames={surahNames} />}
        <GuideHost locale={locale} t={t.guide} />
        <footer className="site-footer">
          <div className="container">
            <div className="footer-app">
              <p className="footer-app-title">{t.home.download.title}</p>
              <StoreButtons d={t.home.download} locale={locale} compact />
            </div>
            <p>{t.footer.nonProfit}</p>
            <p>
              <a href={`/${locale}/guide`}>{t.guide.title}</a>
              {" · "}
              <a href={`/${locale}/credits`}>{t.footer.credits}</a>
              {" · "}
              <a href={`/${locale}/privacy`}>{t.footer.privacy}</a>
              {" · "}
              <a href={`/${locale}/terms`}>{t.footer.terms}</a>
              {" · "}
              <a href={`/${locale}/contact`}>{t.footer.contact}</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
