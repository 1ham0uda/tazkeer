import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { AccountLink } from "@/features/account/AccountLink";
import type { Dictionary } from "@/i18n/dictionaries";
import { LanguageSwitch } from "./LanguageSwitch";
import { Icon } from "./Icon";
import { LogoMark } from "./Logo";
import { NavLinks } from "./NavLinks";
import { ThemeButton } from "./ThemeButton";

export function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" href={`/${locale}`}>
          <LogoMark size={30} />
          <span className="brand-name">{t.meta.siteName}</span>
        </Link>
        <NavLinks
          label={t.a11y.mainNav}
          items={[
            { href: `/${locale}`, label: t.nav.home },
            { href: `/${locale}/prayer-times`, label: t.nav.prayer },
            { href: `/${locale}/qibla`, label: t.nav.qibla },
            { href: `/${locale}/quran`, label: t.nav.quran },
            { href: `/${locale}/listen`, label: t.nav.listen },
            { href: `/${locale}/adhkar`, label: t.nav.adhkar },
            { href: `/${locale}/hadith`, label: t.nav.hadith },
            { href: `/${locale}/names`, label: t.nav.names },
            { href: `/${locale}/tasbih`, label: t.nav.tasbih },
            { href: `/${locale}/tracker`, label: t.nav.tracker },
          ]}
        />
        <div className="header-tools">
          <Link className="icon-button" href={`/${locale}/search`} aria-label={t.siteSearch.open} title={t.siteSearch.open}>
            <Icon name="search" />
          </Link>
          <AccountLink locale={locale} account={t.nav.account} login={t.nav.login} />
          <LanguageSwitch target={other} short={t.a11y.languageSwitchShort} label={t.a11y.languageSwitchLabel} />
          <ThemeButton labels={t.theme} template={t.a11y.themeButton} />
        </div>
      </div>
    </header>
  );
}
