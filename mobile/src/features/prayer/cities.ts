// The website's GeoNames city extract (CC BY 4.0, credited in the app), bundled
// so the city search and "near ..." names work with no connection.
// Built by scripts/build_web_prayer_data.py; loaded on first use only.
import countryNames from "@tazkeer/core/geo/country-names.json";
import type { CityData } from "@tazkeer/core/prayer/cities";

let data: CityData | null = null;

export function cities(): CityData {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  data ??= require("../../../../web/public/data/cities-v1.json") as CityData;
  return data;
}

const names: Record<string, string[] | undefined> = countryNames.names;

/** Country name from the CLDR table (Hermes has no Intl.DisplayNames); the code if unknown. */
export function countryName(code: string, locale: string): string {
  const n = names[code];
  return n?.[locale === "ar" ? 0 : 1] ?? code;
}
