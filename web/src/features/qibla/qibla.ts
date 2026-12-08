import { Coordinates, Qibla } from "adhan";

/** Kaaba point used by adhan-js 4.4.6 Qibla() (see data/test-vectors/qibla-v1.json). */
export const KAABA = { lat: 21.4225241, lon: 39.8261818 };

/** Initial great-circle bearing to the Kaaba, degrees clockwise from true north. */
export function qiblaBearing(lat: number, lon: number): number {
  return Qibla(new Coordinates(lat, lon));
}

/** Great-circle distance to the Kaaba in km (spherical Earth, R = 6371 km). */
export function distanceToKaabaKm(lat: number, lon: number): number {
  const r = Math.PI / 180;
  const dLat = (KAABA.lat - lat) * r;
  const dLon = (KAABA.lon - lon) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * r) * Math.cos(KAABA.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Index 0..7 into N, NE, E, SE, S, SW, W, NW. */
export function compassPoint(bearing: number): number {
  return Math.round((((bearing % 360) + 360) % 360) / 45) % 8;
}

/** Signed smallest difference target - heading, in (-180, 180]. */
export function angleDelta(target: number, heading: number): number {
  const d = (((target - heading) % 360) + 360) % 360;
  return d > 180 ? d - 360 : d;
}
