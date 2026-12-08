import type { Dictionary } from "@/i18n/dictionaries";
import type { AdhkarManifest } from "./content";
import { ReportLink } from "@/features/contact/ReportLink";

/** Source and review status, shown on every adhkar page (ADR 0009). */
export function AdhkarSource({ t, manifest, locale }: { t: Dictionary["adhkar"]; manifest: AdhkarManifest; locale: string }) {
  const { book, editions } = manifest.adhkar;
  const [before, after] = t.source
    .replace("{book}", locale === "ar" ? book.ar : book.en)
    .replace("{author}", locale === "ar" ? book.authorAr : book.authorEn)
    .replace("{version}", editions.ar.source_version.replace("snapshot-", ""))
    .split("{site}");
  return (
    <footer className="fine-print source-note">
      <p>
        {before}
        <a href="https://www.hisnmuslim.com/" rel="noopener noreferrer" dir="ltr">
          hisnmuslim.com
        </a>
        {after}
      </p>
      <p>{t.repeatNote} {t.noTakhrij}</p>
      <p className="review-note">
        {t.reviewNote} <ReportLink />
      </p>
    </footer>
  );
}
