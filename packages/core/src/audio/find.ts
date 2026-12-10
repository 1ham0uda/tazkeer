/**
 * Filtering reciters and surahs on the listening page (website and app):
 * every word typed must appear in one of the names, ignoring diacritics,
 * letter forms and case (the site search's folding). A number matches a surah number.
 */
import { foldForSearch } from "../search/fold";

export function nameFilter(query: string): ((names: string[], number?: number) => boolean) | null {
  const raw = query.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
  if (!raw) return null;
  const words = foldForSearch(raw).split(" ").filter(Boolean);
  const n = /^\d+$/.test(raw) ? Number(raw) : null;
  return (names, number) => {
    if (n !== null && number === n) return true;
    const folded = names.map((x) => foldForSearch(x)).join(" ");
    return words.length > 0 && words.every((w) => folded.includes(w));
  };
}
