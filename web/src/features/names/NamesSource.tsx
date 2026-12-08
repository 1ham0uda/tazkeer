import type { Dictionary } from "@/i18n/dictionaries";
import type { NamesManifest } from "./content";
import { ReportLink } from "@/features/contact/ReportLink";

/** Source and review status, shown on every Names of Allah page (ADR 0009). */
export function NamesSource({ t, manifest }: { t: Dictionary["names"]; manifest: NamesManifest }) {
  const { edition, book } = manifest.names;
  const [before, after] = t.source
    .replace("{book}", book.ar)
    .replace("{author}", book.authorAr)
    .replace("{version}", edition.source_version.replace("commit-", ""))
    .split("{repo}");
  return (
    <footer className="fine-print source-note">
      <p>
        {before}
        <a href="https://github.com/rn0x/Names_Of_Allah_Json" rel="noopener noreferrer" dir="ltr">
          Names_Of_Allah_Json
        </a>
        {after}
      </p>
      <p className="review-note">
        {t.reviewNote} <ReportLink />
      </p>
    </footer>
  );
}
