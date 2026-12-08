"use client";

import { useEffect, useState } from "react";
import { THEME_STORAGE_KEY, isThemeChoice, resolveTheme, themeChoices, type ThemeChoice } from "@/lib/theme";

type Props = { labels: Record<ThemeChoice, string>; groupLabel: string };

function apply(choice: ThemeChoice) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", resolveTheme(choice, prefersDark));
}

export function ThemeToggle({ labels, groupLabel }: Props) {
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

  function select(next: ThemeChoice) {
    setChoice(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies for this page.
    }
    apply(next);
  }

  return (
    <div className="segmented" role="group" aria-label={groupLabel}>
      {themeChoices.map((option) => (
        <button key={option} type="button" aria-pressed={choice === option} onClick={() => select(option)}>
          {labels[option]}
        </button>
      ))}
    </div>
  );
}
