import type { Dictionary } from "@/i18n/dictionaries";

/** Source, rights and review notice for the recitations (ADR 0012). */
export function AudioSource({ t, terms }: { t: Dictionary["audio"]; terms: string }) {
  return (
    <footer className="fine-print source-note">
      <p>
        <strong>{t.sourceTitle}</strong>
      </p>
      <p>{t.sourceText}</p>
      <p>{t.riwayaNote}</p>
      <p>{t.privacy}</p>
      <p>
        <a href={terms} rel="noopener noreferrer">
          {t.terms}
        </a>
      </p>
    </footer>
  );
}
