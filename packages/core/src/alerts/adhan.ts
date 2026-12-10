// Adhan recordings offered for prayer notifications (app only; the website has
// no prayer notifications). Each entry carries where the recording came from
// and the licence as labelled there. Status in docs/03 §4.7: Candidate — verify,
// used by owner decision of 10 December 2026; no rights approval is implied.
//
// Files in the app (mobile/assets/adhan/): `<id>.m4a` is the full adhan for
// playback in the app; `adhan_<id>.caf` / `.wav` is the opening (29 seconds or
// less), the longest sound iOS allows for a notification.

export const muezzinIds = ["harak", "doha", "asim", "aaqib"] as const;
export type MuezzinId = (typeof muezzinIds)[number];

export type Muezzin = {
  id: MuezzinId;
  name: { ar: string; en: string };
  place: { ar: string; en: string };
  /** Page the recording was downloaded from. */
  source: string;
  /** Licence as labelled by the uploader (not verified). */
  licence: "CC0 1.0" | "Public Domain Mark 1.0";
  licenceUrl: string;
  /** Has its own Fajr recording (with the Fajr wording). */
  fajr: boolean;
};

export const muezzins: readonly Muezzin[] = [
  {
    id: "harak",
    name: { ar: "الشيخ عبد الناصر حركة", en: "Sheikh Abdulnasser Harak" },
    place: { ar: "مصر", en: "Egypt" },
    source: "https://archive.org/details/adhan-from-egypt-abdulnasser-harak",
    licence: "Public Domain Mark 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    fajr: false,
  },
  {
    id: "doha",
    name: { ar: "مؤذن من الدوحة", en: "A muezzin in Doha" },
    place: { ar: "قطر", en: "Qatar" },
    source: "https://archive.org/details/adhan.recordings.from.doha.qatar",
    licence: "Public Domain Mark 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    fajr: true,
  },
  {
    id: "asim",
    name: { ar: "عاصم جاويد", en: "Asim Javed" },
    place: { ar: "المركز الإسلامي في ريتشاردسون", en: "Islamic Center of Richardson" },
    source: "https://archive.org/details/icr-friday-prayer-1st-adhan-17th-may-2024-9th-dhul-qadah-1445-by-asim-javed",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    fajr: false,
  },
  {
    id: "aaqib",
    name: { ar: "عاقب عزيز", en: "Aaqib Azeez" },
    place: { ar: "ويكيميديا كومنز", en: "Wikimedia Commons" },
    source: "https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    fajr: false,
  },
];

export const DEFAULT_MUEZZIN: MuezzinId = "harak";
/** The only recording with the Fajr wording; used for Fajr when the chosen muezzin has none. */
export const FAJR_FALLBACK: MuezzinId = "doha";

export const isMuezzin = (v: unknown): v is MuezzinId => (muezzinIds as readonly unknown[]).includes(v);
export const muezzinById = (id: MuezzinId): Muezzin => muezzins.find((m) => m.id === id) ?? muezzins[0];

/**
 * Which full recording to play for a prayer. Fajr has extra wording, so a
 * muezzin without a Fajr recording falls back to one that has it.
 */
export function fullAdhan(id: MuezzinId, prayer: string): { muezzin: MuezzinId; fajr: boolean } {
  if (prayer !== "fajr") return { muezzin: id, fajr: false };
  return muezzinById(id).fajr ? { muezzin: id, fajr: true } : { muezzin: FAJR_FALLBACK, fajr: true };
}
