// QuranEnc English translation (Rowwad) and Arabic tafsir (al-Muyassar), per ayah (ADR 0011, 0019).
import { noteFiles } from "./files";

export type AyahNote = { n: number; en: string; fn?: string; tafsir: string };
type Edition = { edition_id: string; display_title?: string; source_version: string; source_url: string; source_name?: string; source_home?: string; attribution_text?: string };
export type NotesManifest = { notes: { translation: Edition; tafsir: Edition } };

const cache = new Map<number, AyahNote[]>();
export function loadNotes(surah: number): AyahNote[] {
  let n = cache.get(surah);
  if (!n) cache.set(surah, (n = (noteFiles[surah]() as { ayahs: AyahNote[] }).ayahs));
  return n;
}
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
export const notesManifest = () => require("../../content/quran-notes/manifest.json") as NotesManifest;
