"use client";

import { useEffect } from "react";
import { setSetting, useSettingMaybe } from "@/features/sync/settingsStore";
import { applyResolvedTheme, resolveTheme, type ThemeChoice } from "@/lib/theme";

type Props = { labels: Record<ThemeChoice, string>; template: string };

const prefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const apply = (choice: ThemeChoice) => applyResolvedTheme(resolveTheme(choice, prefersDark()));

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

/**
 * One button that switches between light and dark, so every press visibly
 * changes the page. Until it is first pressed the site follows the device
 * ("auto"). Independent of language and location.
 */
export function ThemeButton({ labels, template }: Props) {
  // Follows the account (ADR 0015); a change from another device is applied here too.
  const saved = useSettingMaybe("theme");
  const choice = saved ?? "system";
  useEffect(() => {
    if (saved) apply(saved);
  }, [saved]);

  useEffect(() => {
    if (choice !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [choice]);

  // What a press switches to: the opposite of what is on screen now.
  const shown = () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  function toggle() {
    const next = shown() === "dark" ? "light" : "dark";
    setSetting("theme", next);
    apply(next);
  }

  const resolved = saved ? resolveTheme(saved, typeof window !== "undefined" && prefersDark()) : null;
  const next: ThemeChoice = resolved === "dark" ? "light" : "dark";
  const label = template.replace("{current}", labels[choice]).replace("{next}", labels[next]);
  return (
    <button type="button" className="icon-button" onClick={toggle} aria-label={label} title={label}>
      <Icon choice={choice} />
    </button>
  );
}
