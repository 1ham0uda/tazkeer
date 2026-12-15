import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { GuideButton } from "@/features/guide/GuideButton";
import { AccountLink } from "@/features/account/AccountLink";
import { flagForPath } from "@/features/admin/flags";
import { getFlags } from "@/server/flags";
import type { Dictionary } from "@/i18n/dictionaries";
import { LanguageSwitch } from "./LanguageSwitch";
import { Icon } from "./Icon";
import { LogoMark } from "./Logo";
import { NavLinks } from "./NavLinks";
import { ThemeButton } from "./ThemeButton";

export async function SiteHeader({ locale, t }: { locale: Locale; t: Dictionary }) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const flags = await getFlags();
  // A switched-off feature disappears from the navigation; the proxy still
  // blocks the destination itself for any link that is already on screen.
  const items = [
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
  ].filter((item) => {
    const flag = flagForPath(item.href);
    return !flag || flags[flag];
  });
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link className="brand" href={`/${locale}`}>
          <LogoMark size={34} />
          <span className="brand-name">{t.meta.siteName}</span>
        </Link>
        <NavLinks label={t.a11y.mainNav} items={items} />
        <div className="header-tools">
          {flags.search && (
            <Link className="icon-button" href={`/${locale}/search`} aria-label={t.siteSearch.open} title={t.siteSearch.open}>
              <Icon name="search" />
            </Link>
          )}
          <GuideButton label={t.guide.button} />
          <AccountLink locale={locale} account={t.nav.account} login={t.nav.login} />
          <LanguageSwitch target={other} short={t.a11y.languageSwitchShort} label={t.a11y.languageSwitchLabel} />
          <ThemeButton labels={t.theme} template={t.a11y.themeButton} />
        </div>
      </div>
    </header>
  );
}
