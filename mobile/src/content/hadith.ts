// The hadith index bundled in the app (book and chapter names, counts) and
// the source details, from the website export (ADR 0009, 0019). The chapter
// files are downloaded: see src/features/hadith/pack.ts.
import type { BookInfo, PackManifest } from "@tazkeer/core/hadith/pack";

export type HadithMeta = Omit<PackManifest, "files">;
/* eslint-disable @typescript-eslint/no-require-imports */
export const bundledBooks = () => (require("../../content/hadith/index.json") as { books: BookInfo[] }).books;
export const bundledHadithManifest = () => require("../../content/hadith/manifest.json") as HadithMeta;
