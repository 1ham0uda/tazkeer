"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Mirrors contact.report in the dictionaries; kept here so source notes need no extra props.
const LABEL = { ar: "أبلغ عن خطأ", en: "Report a mistake" } as const;

/** "Report a mistake" link under a review note: opens the contact form about this page. */
export function ReportLink() {
  const path = usePathname() ?? "/ar";
  const locale = path.startsWith("/en") ? "en" : "ar";
  return (
    <Link className="report-link" href={`/${locale}/contact?about=content&from=${encodeURIComponent(path)}`}>
      {LABEL[locale]}
    </Link>
  );
}
