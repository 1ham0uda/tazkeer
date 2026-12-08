"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { switchLocalePath, type Locale } from "@/i18n/config";

type Props = { target: Locale; label: string };

export function LanguageSwitch({ target, label }: Props) {
  const pathname = usePathname() ?? "/";
  return (
    <Link className="language-switch" href={switchLocalePath(pathname, target)} hrefLang={target} lang={target}>
      {label}
    </Link>
  );
}
