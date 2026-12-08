import type { CityData } from "@/features/prayer/cities";
import { nearestCity } from "@/features/prayer/cities";
import type { SavedLocation } from "@/features/prayer/storage";

/** Moving further than this from the saved GPS point updates the location. */
export const MOVE_KM = 5;

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** A saved location from device coordinates: rounded to about 100 m and named after the nearest city. */
export function gpsLocation(data: CityData, lat: number, lon: number, deviceTimeZone: string | undefined): SavedLocation | null {
  const near = nearestCity(data, round3(lat), round3(lon));
  if (!near) return null;
  return {
    source: "gps",
    name: near.city.name,
    countryCode: near.city.countryCode,
    lat: round3(lat),
    lon: round3(lon),
    timeZone: deviceTimeZone || near.city.timeZone,
  };
}

/** Whether a fresh GPS reading should replace the saved location. Only GPS locations follow the device. */
export function shouldFollow(saved: SavedLocation | null, auto: boolean, lat: number, lon: number): boolean {
  return !!saved && saved.source === "gps" && auto && distanceKm(saved, { lat, lon }) > MOVE_KM;
}

/** True only when the browser already allows location: an automatic check must never ask. */
export async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    if (!("geolocation" in navigator) || !navigator.permissions?.query) return false;
    return (await navigator.permissions.query({ name: "geolocation" })).state === "granted";
  } catch {
    return false;
  }
}
