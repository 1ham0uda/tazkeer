// Language, theme and Hijri adjustment, kept on the phone.
// The app language is independent of country, GPS and prayer region (AGENTS.md section 8).
import { getLocales } from "expo-localization";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { isHijriOffset } from "@tazkeer/core/hijri/hijri";
import { isThemeChoice, resolveTheme, type ThemeChoice } from "@tazkeer/core/theme/theme";
import { themes, type Colors } from "./colors";
import { dictionaries, isLocale, type Dictionary, type Locale } from "./i18n";
import { readText, writeText } from "./kv";

const LOCALE_KEY = "tazkeer.locale";
const THEME_KEY = "tazkeer.theme";
const HIJRI_KEY = "tazkeer.hijriOffset";

function deviceLocale(): Locale {
  return getLocales()[0]?.languageCode === "ar" ? "ar" : "en";
}

type Prefs = {
  locale: Locale;
  rtl: boolean;
  t: Dictionary;
  theme: ThemeChoice;
  scheme: "light" | "dark";
  colors: Colors;
  hijriOffset: number;
  setLocale: (l: Locale) => void;
  setTheme: (c: ThemeChoice) => void;
  setHijriOffset: (n: number) => void;
};

const Ctx = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = readText(LOCALE_KEY);
    return isLocale(saved) ? saved : deviceLocale();
  });
  const [theme, setThemeState] = useState<ThemeChoice>(() => {
    const saved = readText(THEME_KEY);
    return isThemeChoice(saved) ? saved : "system";
  });
  const [hijriOffset, setHijriState] = useState<number>(() => {
    const saved = Number(readText(HIJRI_KEY));
    return isHijriOffset(saved) ? saved : 0;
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
      hijriOffset,
      setLocale: (l) => {
        writeText(LOCALE_KEY, l);
        setLocaleState(l);
      },
      setTheme: (c) => {
        writeText(THEME_KEY, c);
        setThemeState(c);
      },
      setHijriOffset: (n) => {
        if (!isHijriOffset(n)) return;
        writeText(HIJRI_KEY, String(n));
        setHijriState(n);
      },
    };
  }, [locale, theme, system, hijriOffset]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const p = useContext(Ctx);
  if (!p) throw new Error("usePrefs outside PrefsProvider");
  return p;
}
