import { AudioDock } from "@/features/audio/AudioDock";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { TrackerSync } from "@/features/tracker/TrackerSync";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { isReviewEdition } from "@/lib/edition";
import { isLocale, localeDirection, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { themeBootScript } from "@/lib/theme";
import "@/styles/tokens.css";
import "@/styles/globals.css";

type Params = Promise<{ locale: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3EDE7" },
    { media: "(prefers-color-scheme: dark)", color: "#30252D" },
  ],
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    title: { default: t.meta.title, template: `%s — ${t.meta.siteName}` },
    description: t.meta.description,
    alternates: { languages: { ar: "/ar", en: "/en" } },
    // Pre-launch: keep every page out of search indexes until Web Gate B/C.
    robots: { index: false, follow: false, nocache: isReviewEdition },
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const surahNames = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];

  return (
    <html lang={locale} dir={localeDirection[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {t.a11y.skipToContent}
        </a>
        {isReviewEdition && (
          <p className="review-banner" role="note">
            {t.review.banner}
          </p>
        )}
        <SiteHeader locale={locale} t={t} />
        <TrackerSync />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <AudioDock locale={locale} t={t.audio} surahNames={surahNames} />
        <footer className="site-footer">
          <div className="container">
            <p>{t.footer.notice}</p>
            <p>{t.footer.nonProfit}</p>
            <p>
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
