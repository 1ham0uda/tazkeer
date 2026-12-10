export { isThemeChoice, resolveTheme, themeChoices, type ThemeChoice } from "@tazkeer/core/theme/theme";

export const THEME_STORAGE_KEY = "tazkeer-theme";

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
 * Theme is independent of language, country and location. Light until the
 * reader picks otherwise (owner's choice, 10 December 2026).
 */
export const themeBootScript = `(function(){try{var c=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(c!=="light"&&c!=="dark"&&c!=="system")c="light";var d=c==="dark"||(c==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";document.documentElement.setAttribute("data-theme",t);var m=document.createElement("meta");m.name="theme-color";m.content=${JSON.stringify(
  THEME_BAR_COLORS,
)}[t];document.head.appendChild(m);}catch(e){}})();`;
