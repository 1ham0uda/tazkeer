// Language and theme choices, kept on the device (expo-sqlite key-value store).
// The app language is independent of country, GPS and prayer region (AGENTS.md section 8).
import { getLocales } from "expo-localization";
import Storage from "expo-sqlite/kv-store";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { isThemeChoice, resolveTheme, type ThemeChoice } from "@tazkeer/core/theme/theme";
import { themes, type Colors } from "./colors";
import { dictionaries, isLocale, type Dictionary, type Locale } from "./i18n";

const LOCALE_KEY = "tazkeer.locale";
const THEME_KEY = "tazkeer.theme";

function deviceLocale(): Locale {
  const code = getLocales()[0]?.languageCode;
  return code === "ar" ? "ar" : "en";
}

type Prefs = {
  locale: Locale;
  rtl: boolean;
  t: Dictionary;
  theme: ThemeChoice;
  scheme: "light" | "dark";
  colors: Colors;
  setLocale: (l: Locale) => void;
  setTheme: (c: ThemeChoice) => void;
};

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = Storage.getItemSync(LOCALE_KEY);
    return isLocale(saved) ? saved : deviceLocale();
  });
  const [theme, setThemeState] = useState<ThemeChoice>(() => {
    const saved = Storage.getItemSync(THEME_KEY);
    return isThemeChoice(saved) ? saved : "system";
  });
  const system = useColorScheme();
  const value = useMemo<Prefs>(() => {
    const scheme = resolveTheme(theme, system === "dark");
    return {
      locale,
      rtl: locale === "ar",
      t: dictionaries[locale],
      theme,
      scheme,
      colors: themes[scheme],
      setLocale: (l) => {
        Storage.setItemSync(LOCALE_KEY, l);
        setLocaleState(l);
      },
      setTheme: (c) => {
        Storage.setItemSync(THEME_KEY, c);
        setThemeState(c);
      },
    };
  }, [locale, theme, system]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const p = useContext(Ctx);
  if (!p) throw new Error("usePrefs outside PrefsProvider");
  return p;
}
