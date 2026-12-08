"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { switchLocalePath, type Locale } from "@/i18n/config";

type Props = { target: Locale; short: string; label: string };

export function LanguageSwitch({ target, short, label }: Props) {
  const pathname = usePathname() ?? "/";
  return (
    <Link className="icon-button lang-button" href={switchLocalePath(pathname, target)} hrefLang={target} lang={target} aria-label={label} title={label}>
      {short}
    </Link>
  );
}
