export type CityData = {
  timeZones: string[];
  rows: [name: string, arabicAliases: string, lat: number, lon: number, countryCode: string, timeZoneIndex: number][];
};

export type City = { name: string; countryCode: string; lat: number; lon: number; timeZone: string };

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

function toCity(data: CityData, row: CityData["rows"][number]): City {
  return { name: row[0], countryCode: row[4], lat: row[2], lon: row[3], timeZone: data.timeZones[row[5]] };
}

/**
 * Search-only folding for place names: lower-case, strip Latin accents and
 * Arabic diacritics, unify alef/yaa/taa-marbuta forms. Never used on
 * religious text.
 */
export function foldForSearch(text: string): string {
  // Unify Arabic letters before NFD, which would split أ/إ/آ into alef + mark.
  return text
    .replace(/[أإآ]/g, "ا")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٕـ]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .trim();
}

/** Rows are sorted by population, so earlier matches are larger cities. */
export function searchCities(data: CityData, query: string, limit = 8): City[] {
  const q = foldForSearch(query);
  if (q.length < 2) return [];
  const qNoAl = q.startsWith("ال") ? q.slice(2) : q;
  const starts: City[] = [];
  const contains: City[] = [];
  for (const row of data.rows) {
    const names = [row[0], ...(row[1] ? row[1].split("|") : [])].map(foldForSearch);
    const bare = names.map((n) => (n.startsWith("ال") ? n.slice(2) : n));
    if (names.some((n) => n.startsWith(q)) || bare.some((n) => n.startsWith(qNoAl))) starts.push(toCity(data, row));
    else if (contains.length < limit && names.some((n) => n.includes(q))) contains.push(toCity(data, row));
    if (starts.length >= limit) break;
  }
  return [...starts, ...contains].slice(0, limit);
}

/** Nearest listed city by great-circle distance, with the distance in km. */
export function nearestCity(data: CityData, lat: number, lon: number): { city: City; km: number } | null {
  const toRad = Math.PI / 180;
  let best: CityData["rows"][number] | null = null;
  let bestKm = Infinity;
  for (const row of data.rows) {
    const dLat = (row[2] - lat) * toRad;
    const dLon = (row[3] - lon) * toRad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * toRad) * Math.cos(row[2] * toRad) * Math.sin(dLon / 2) ** 2;
    const km = 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
    if (km < bestKm) {
      bestKm = km;
      best = row;
    }
  }
  return best ? { city: toCity(data, best), km: bestKm } : null;
}
