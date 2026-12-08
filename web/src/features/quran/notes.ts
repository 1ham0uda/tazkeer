import { readFileSync } from "node:fs";
import path from "node:path";

/** QuranEnc English translation and Arabic tafsir per ayah (ADR 0011), from scripts/export_web_sections.py. */
export type AyahNote = { n: number; en: string; fn?: string; tafsir: string };
type Edition = { edition_id: string; source_version: string; source_url: string };
export type NotesManifest = { notes: { translation: Edition; tafsir: Edition } };

const dir = path.join(process.cwd(), "content", "quran-notes");

export function notesAvailable(): boolean {
  try {
    readFileSync(path.join(dir, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

export const loadNotes = (surah: number) => (JSON.parse(readFileSync(path.join(dir, "surah", `${String(surah).padStart(3, "0")}.json`), "utf8")) as { ayahs: AyahNote[] }).ayahs;
export const loadNotesManifest = () => JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as NotesManifest;
