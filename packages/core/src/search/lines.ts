import { foldForSearch } from "./fold";

/**
 * Matching over a folded line index held as strings (the app's Quran search).
 * The index is used only to find lines; results always show the original text.
 */
export function queryWords(query: string): string[] | null {
  const words = foldForSearch(query).split(" ").filter(Boolean);
  return words.join("").length < 2 ? null : words;
}

/** Indexes (0-based) of lines that contain every word. */
export function matchingLineIndexes(lines: readonly string[], words: readonly string[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < lines.length; i++) if (words.every((w) => lines[i].includes(w))) out.push(i);
  return out;
}
