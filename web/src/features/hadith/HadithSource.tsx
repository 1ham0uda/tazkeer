import type { Dictionary } from "@/i18n/dictionaries";
import type { HadithManifest } from "./content";
import { ReportLink } from "@/features/contact/ReportLink";

/** Source, numbering, grading and review notes, shown on every hadith page (ADR 0009). */
export function HadithSource({ t, manifest }: { t: Dictionary["hadith"]; manifest: HadithManifest }) {
  const { edition, originalSource } = manifest.hadith;
  const parts = t.source.replace("{version}", edition.source_version.replace("commit-", "")).split(/(\{site\}|\{repo\})/);
  return (
    <footer className="fine-print source-note">
      <p>
        {parts.map((part, i) =>
          part === "{site}" ? (
            <a key={i} href={originalSource.url} rel="noopener noreferrer" dir="ltr">
              {originalSource.name}
            </a>
          ) : part === "{repo}" ? (
            <a key={i} href={edition.source_url} rel="noopener noreferrer" dir="ltr">
              hadith-json
            </a>
          ) : (
            part
          ),
        )}
      </p>
      <p>
        {t.numberNote} {t.noGrading}
      </p>
      <p className="review-note">
        {t.reviewNote} <ReportLink />
      </p>
    </footer>
  );
}
