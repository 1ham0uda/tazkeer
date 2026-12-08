"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

export function GoToPage({ locale, max, labels }: { locale: string; max: number; labels: { label: string; go: string } }) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  return (
    <form
      className="goto-page"
      onSubmit={(e) => {
        e.preventDefault();
        // Accept Arabic-Indic digits as well as ASCII.
        const n = Number(value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).trim());
        if (Number.isInteger(n) && n >= 1 && n <= max) router.push(`/${locale}/quran/page/${n}`);
      }}
    >
      <label htmlFor={id}>{labels.label}</label>
      <input id={id} inputMode="numeric" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} size={4} />
      <button type="submit" className="button">
        {labels.go}
      </button>
    </form>
  );
}
