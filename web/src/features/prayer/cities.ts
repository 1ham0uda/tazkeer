import type { CityData } from "@tazkeer/core/prayer/cities";

export * from "@tazkeer/core/prayer/cities";

export const CITIES_URL = "/data/cities-v1.json";

let cache: Promise<CityData> | null = null;

export function loadCities(): Promise<CityData> {
  cache ??= fetch(CITIES_URL).then((res) => {
    if (!res.ok) throw new Error(`cities ${res.status}`);
    return res.json() as Promise<CityData>;
  });
  cache.catch(() => {
    cache = null;
  });
  return cache;
}

