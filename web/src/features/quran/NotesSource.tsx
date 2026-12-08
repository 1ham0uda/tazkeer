import type { Dictionary } from "@/i18n/dictionaries";
import type { NotesManifest } from "./notes";
import { ReportLink } from "@/features/contact/ReportLink";

/** Source and review notes for the translation and tafsir (ADR 0011). */
export function NotesSource({ t, manifest }: { t: Dictionary["quran"]; manifest: NotesManifest }) {
  const m = manifest.notes;
  const [before, after] = t.notes.source.replace("{tv}", m.translation.source_version).replace("{fv}", m.tafsir.source_version).split("{site}");
  return (
    <footer className="fine-print source-note">
      <p>
        {before}
        <a href="https://quranenc.com" rel="noopener noreferrer" dir="ltr">
          QuranEnc.com
        </a>
        {after}
      </p>
      <p>{t.notes.translationNote}</p>
      <p className="review-note">
        {t.notes.reviewNote} <ReportLink />
      </p>
    </footer>
  );
}
