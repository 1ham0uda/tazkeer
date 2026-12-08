"use client";

import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY, isThemeChoice, resolveTheme, themeChoices, type ThemeChoice } from "@/lib/theme";

type Props = { labels: Record<ThemeChoice, string>; template: string };

function apply(choice: ThemeChoice) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", resolveTheme(choice, prefersDark));
}

const nextOf = (c: ThemeChoice): ThemeChoice => themeChoices[(themeChoices.indexOf(c) + 1) % themeChoices.length];

function Icon({ choice }: { choice: ThemeChoice }) {
  const common = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, focusable: false };
  if (choice === "light")
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </svg>
    );
  if (choice === "dark")
    return (
      <svg {...common}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** One button that cycles Auto → Light → Dark. Independent of language and location. */
export function ThemeButton({ labels, template }: Props) {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from storage after hydration
    if (isThemeChoice(stored)) setChoice(stored);
  }, []);

  useEffect(() => {
    if (choice !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [choice]);

  function cycle() {
    const next = nextOf(choice);
    setChoice(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage may be unavailable; the choice still applies to this page.
    }
    apply(next);
  }

  const label = template.replace("{current}", labels[choice]).replace("{next}", labels[nextOf(choice)]);
  return (
    <button type="button" className="icon-button" onClick={cycle} aria-label={label} title={label}>
      <Icon choice={choice} />
    </button>
  );
}
