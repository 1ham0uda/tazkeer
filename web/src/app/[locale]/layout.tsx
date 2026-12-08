import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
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
    robots: { index: false, follow: false },
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const other = locale === "ar" ? "en" : "ar";

  return (
    <html lang={locale} dir={localeDirection[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {t.a11y.skipToContent}
        </a>
        <header className="site-header">
          <div className="container header-inner">
            <a className="brand" href={`/${locale}`}>
              <LogoMark size={30} />
              <span>{t.meta.siteName}</span>
            </a>
            <nav aria-label={t.a11y.mainNav} className="header-nav">
              <a href={`/${locale}#features`}>{t.nav.features}</a>
            </nav>
            <div className="header-tools">
              <ThemeToggle labels={t.theme} groupLabel={t.a11y.themeGroup} />
              <LanguageSwitch target={other} label={t.a11y.languageSwitch} />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="container">
            <p>{t.footer.notice}</p>
            <p>{t.footer.nonProfit}</p>
            <p>
              <a href={`/${locale}/credits`}>{t.footer.credits}</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
