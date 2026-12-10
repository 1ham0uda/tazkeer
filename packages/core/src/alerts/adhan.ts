// Adhan recordings offered for prayer notifications (app only; the website has
// no prayer notifications): the adhans of Masjid al-Haram and the Prophet's
// Mosque, recorded from the broadcast and published on the Internet Archive
// with a public-domain or Creative Commons label. Each entry carries where it
// came from and the licence as labelled there. Status in docs/03 §4.7:
// Candidate — verify, used by owner decision of 10 December 2026; no rights
// approval is implied.
//
// Files in the app (mobile/assets/adhan/): `<file>.m4a` is a full adhan for
// playback in the app; `adhan_<id>.wav` is the opening (29 seconds or less),
// the longest sound iOS allows for a notification.

export const muezzinIds = ["mulla", "naif", "faisal"] as const;
export type MuezzinId = (typeof muezzinIds)[number];
/** The full recordings bundled with the app. */
export type AdhanFile = MuezzinId | "faisal-fajr" | "makkah-fajr";

export type AdhanSource = {
  file: AdhanFile;
  /** What was recorded, as the source titles it. */
  title: string;
  /** Page the recording was downloaded from. */
  url: string;
  /** Licence as labelled by the uploader (not verified). */
  licence: "CC0 1.0" | "CC BY 3.0" | "Public Domain";
  licenceUrl: string;
};

export type Muezzin = {
  id: MuezzinId;
  name: { ar: string; en: string };
  place: { ar: string; en: string };
  /** The recording used for every prayer except Fajr. */
  full: AdhanFile;
  /** The Fajr recording (with the Fajr wording). */
  fajr: AdhanFile;
  /** Said when the Fajr recording is by another muezzin. */
  fajrNote: { ar: string; en: string } | null;
};

const ia = (id: string) => `https://archive.org/details/${id}`;

export const adhanSources: readonly AdhanSource[] = [
  {
    file: "mulla",
    title: "Isha Azan 14th Oct 2010 by Ali Ahmed Mullah",
    url: ia("IshaAzan14thOct2010ByAliAhmedMullah"),
    licence: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0/",
  },
  {
    file: "naif",
    title: "2nd Feb 2011 Makkah Maghrib Azan by Sheikh Naif",
    url: ia("2ndFeb2011MakkahMaghribAzanBySheikhNaif"),
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  {
    file: "makkah-fajr",
    title: "Makkah Fajr Azan 14th July 2008 (www.haramainrecordings.com)",
    url: ia("MakkahFajrAzan14thJuly2008.wmv"),
    licence: "Public Domain",
    licenceUrl: "https://creativecommons.org/licenses/publicdomain/",
  },
  {
    file: "faisal",
    title: "1st Aug 09 Madinah Maghrib Azan by Faisal Noman",
    url: ia("MadinahAzanByFaisalNoman"),
    licence: "Public Domain",
    licenceUrl: "https://creativecommons.org/licenses/publicdomain/",
  },
  {
    file: "faisal-fajr",
    title: "Madinah Fajr Azan by Sheikh Faisal Numan",
    url: ia("MadinahFajrAzan"),
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
];

const makkahFajr = { ar: "أذان الفجر من الحرم المكي (تسجيل 14 يوليو 2008).", en: "The Fajr adhan is from Masjid al-Haram (recorded 14 July 2008)." };

export const muezzins: readonly Muezzin[] = [
  {
    id: "mulla",
    name: { ar: "الشيخ علي أحمد ملا", en: "Sheikh Ali Ahmed Mulla" },
    place: { ar: "المسجد الحرام، مكة المكرمة", en: "Masjid al-Haram, Makkah" },
    full: "mulla",
    fajr: "makkah-fajr",
    fajrNote: makkahFajr,
  },
  {
    id: "naif",
    name: { ar: "الشيخ نايف فيدة", en: "Sheikh Naif Fida" },
    place: { ar: "المسجد الحرام، مكة المكرمة", en: "Masjid al-Haram, Makkah" },
    full: "naif",
    fajr: "makkah-fajr",
    fajrNote: makkahFajr,
  },
  {
    id: "faisal",
    name: { ar: "الشيخ فيصل نعمان", en: "Sheikh Faisal Nouman" },
    place: { ar: "المسجد النبوي، المدينة المنورة", en: "The Prophet's Mosque, Madinah" },
    full: "faisal",
    fajr: "faisal-fajr",
    fajrNote: null,
  },
];

/** The alarm sound file for a recording (iOS bundle; built by scripts/build_adhan_audio.sh). */
export const alarmSound = (file: AdhanFile) => `adhan_full_${file.replace("-", "_")}.caf`;

export const DEFAULT_MUEZZIN: MuezzinId = "mulla";

export const isMuezzin = (v: unknown): v is MuezzinId => (muezzinIds as readonly unknown[]).includes(v);
export const muezzinById = (id: MuezzinId): Muezzin => muezzins.find((m) => m.id === id) ?? muezzins[0];

/** Which full recording to play for a prayer: Fajr has its own wording, so its own recording. */
export function fullAdhan(id: MuezzinId, prayer: string): { file: AdhanFile; note: { ar: string; en: string } | null } {
  const m = muezzinById(id);
  return prayer === "fajr" ? { file: m.fajr, note: m.fajrNote } : { file: m.full, note: null };
}
