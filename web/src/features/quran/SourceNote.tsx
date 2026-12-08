import type { Dictionary } from "@/i18n/dictionaries";
import type { QuranManifest } from "./content";

export function SourceNote({ t, manifest, notice }: { t: Dictionary["quran"]; manifest: QuranManifest; notice: string }) {
  return (
    <footer className="fine-print source-note">
      <p>
        {t.source}{" "}
        <a href="https://tanzil.net" rel="noopener noreferrer" dir="ltr">
          tanzil.net
        </a>
        {" · "}
        {t.version.replace("{version}", manifest.quran.edition.source_version)}
      </p>
      <p>{t.fontNote.replace("{font}", manifest.font.version)}</p>
      <details>
        <summary>{t.noticeTitle}</summary>
        <pre className="notice" dir="ltr" lang="en">
          {notice}
        </pre>
      </details>
    </footer>
  );
}
