export const themeChoices = ["system", "light", "dark"] as const;
export type ThemeChoice = (typeof themeChoices)[number];
export const THEME_STORAGE_KEY = "tazkeer-theme";

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return typeof value === "string" && (themeChoices as readonly string[]).includes(value);
}

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): "light" | "dark" {
  if (choice === "system") return prefersDark ? "dark" : "light";
  return choice;
}

/** Browser bar colour (address bar, status bar on phones) for each theme: the page background. */
export const THEME_BAR_COLORS = { light: "#F3EDE7", dark: "#30252D" } as const;

/**
 * Sets the theme on the page and the browser bar colour to match. The bar meta
 * tag is created here, not rendered by React, so a language change (which
 * re-renders the layout) cannot reset it to the phone's own light/dark setting.
 */
export function applyResolvedTheme(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = THEME_BAR_COLORS[theme];
}

/**
 * Runs before first paint so the page never flashes the wrong theme.
 * Theme is independent of language, country and location.
 */
export const themeBootScript = `(function(){try{var c=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(c!=="light"&&c!=="dark")c="system";var d=c==="dark"||(c==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";document.documentElement.setAttribute("data-theme",t);var m=document.createElement("meta");m.name="theme-color";m.content=${JSON.stringify(
  THEME_BAR_COLORS,
)}[t];document.head.appendChild(m);}catch(e){}})();`;
