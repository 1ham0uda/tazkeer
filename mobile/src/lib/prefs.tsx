// Language, theme and Hijri adjustment, kept on the phone.
// The app language is independent of country, GPS and prayer region (AGENTS.md section 8).
import { getLocales } from "expo-localization";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { isHijriOffset } from "@tazkeer/core/hijri/hijri";
import { isThemeChoice, resolveTheme, type ThemeChoice } from "@tazkeer/core/theme/theme";
import { themes, type Colors } from "./colors";
import { dictionaries, isLocale, type Dictionary, type Locale } from "./i18n";
import { markDirty } from "@/features/sync/dirty";
import { readText, writeText } from "./kv";

const LOCALE_KEY = "tazkeer.locale";
export const THEME_KEY = "tazkeer.theme";
export const HIJRI_KEY = "tazkeer.hijriOffset";

// Theme and Hijri adjustment follow the account (settings document, stage M4);
// when the account's copy is applied, the provider reads them again.
const reloaders = new Set<() => void>();
export const reloadPrefs = () => reloaders.forEach((r) => r());
export const readTheme = (): ThemeChoice => {
  const saved = readText(THEME_KEY);
  // Light until the user picks otherwise (owner's choice, 10 December 2026).
  return isThemeChoice(saved) ? saved : "light";
};
export const readHijriOffset = (): number => {
  const saved = Number(readText(HIJRI_KEY));
  return isHijriOffset(saved) ? saved : 0;
};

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
  const [theme, setThemeState] = useState<ThemeChoice>(readTheme);
  const [hijriOffset, setHijriState] = useState<number>(readHijriOffset);
  useEffect(() => {
    const r = () => {
      setThemeState(readTheme());
      setHijriState(readHijriOffset());
    };
    reloaders.add(r);
    return () => {
      reloaders.delete(r);
    };
  }, []);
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
        markDirty("settings");
      },
      setHijriOffset: (n) => {
        if (!isHijriOffset(n)) return;
        writeText(HIJRI_KEY, String(n));
        setHijriState(n);
        markDirty("settings");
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
