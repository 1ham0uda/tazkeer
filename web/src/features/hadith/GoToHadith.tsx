"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

/** Jump to a hadith by its number in this edition. */
export function GoToHadith({ locale, slug, max, labels }: { locale: string; slug: string; max: number; labels: { goToLabel: string; goToButton: string; goToInvalid: string } }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const nf = new Intl.NumberFormat(locale);
  return (
    <form
      className="goto-page goto-hadith"
      onSubmit={(e) => {
        e.preventDefault();
        // Accept Arabic-Indic digits as well as ASCII.
        const n = Number(value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).trim());
        if (!Number.isInteger(n) || n < 1 || n > max) return setError(true);
        setError(false);
        router.push(`/${locale}/hadith/${slug}/n/${n}`);
      }}
    >
      <label htmlFor={id}>{labels.goToLabel}</label>
      <input id={id} inputMode="numeric" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} size={6} aria-invalid={error} />
      <button type="submit" className="button">
        {labels.goToButton}
      </button>
      {error && (
        <p className="form-hint" role="alert">
          {labels.goToInvalid.replace("{max}", nf.format(max))}
        </p>
      )}
    </form>
  );
}
