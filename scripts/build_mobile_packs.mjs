#!/usr/bin/env node
// Builds the content packs that ship inside the mobile app (ADR 0019,
// docs/16_MOBILE_APP_PLAN.md stage M3) from the website export in web/content.
//
// - Every file is checked against the sha256 in its export manifest first;
//   any mismatch stops the build. Files are copied byte for byte.
// - The two search indexes (plain text, matching only) are wrapped in JSON so
//   the bundler can load them; their lines are not changed.
// - mobile/content/packs.json records each pack's edition, export date and a
//   pack checksum (sha256 over the sorted "path sha256" lines).
//
// Usage: node scripts/build_mobile_packs.mjs
// Output: mobile/content/ (git-ignored, like web/content).

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPhrases, phraseRefs } from "../packages/core/src/alerts/phrases.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "web", "content");
const fontsSrc = path.join(root, "web", "public", "content", "fonts");
const out = path.join(root, "mobile", "content");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const fail = (msg) => {
  console.error(`build_mobile_packs: ${msg}`);
  process.exit(1);
};

if (!existsSync(src)) fail(`missing ${src}; run the web content export first`);

/** Bundled packs. Hadith (about 50 MB without its search files) is a download; only its index is bundled, below. */
const PACKS = {
  quran: (m) => m.quran.edition.edition_id,
  "quran-notes": (m) => `${m.notes.translation.edition_id}+${m.notes.tafsir.edition_id}`,
  adhkar: (m) => `${m.adhkar.editions.ar.edition_id}+${m.adhkar.editions.en.edition_id}`,
  names: (m) => m.names.edition.edition_id,
  "quran-search": () => "tanzil-simple-clean-v11+quranenc-en-rowwad",
};

rmSync(out, { recursive: true, force: true });
const summary = { builtAt: new Date().toISOString(), packs: {} };

for (const [pack, edition] of Object.entries(PACKS)) {
  const manifestPath = path.join(src, pack, "manifest.json");
  if (!existsSync(manifestPath)) fail(`missing ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const files = manifest.files ?? fail(`${pack}: manifest has no files list`);
  const lines = [];
  for (const [rel, expected] of Object.entries(files)) {
    const from = path.join(src, pack, rel);
    if (!existsSync(from)) fail(`${pack}/${rel}: missing`);
    const buf = readFileSync(from);
    const got = sha256(buf);
    if (got !== expected) fail(`${pack}/${rel}: sha256 ${got} does not match the manifest (${expected})`);
    const to = path.join(out, pack, rel);
    mkdirSync(path.dirname(to), { recursive: true });
    if (rel.endsWith(".txt") && pack === "quran-search" && rel !== "TANZIL-NOTICE.txt") {
      // Search index: one ayah per line, Mushaf order. Wrapped, not changed.
      writeFileSync(to.replace(/\.txt$/, ".json"), JSON.stringify({ lines: buf.toString("utf8").replace(/\n$/, "").split("\n") }));
    } else {
      copyFileSync(from, to);
    }
    lines.push(`${pack}/${rel} ${got}`);
  }
  copyFileSync(manifestPath, path.join(out, pack, "manifest.json"));
  lines.sort();
  summary.packs[pack] = {
    edition: edition(manifest),
    exportedAt: manifest.exportedAt,
    files: lines.length,
    sha256: sha256(lines.join("\n")),
  };
}

// Hadith: only the book and chapter index ships inside the app, so the list
// shows before anything is downloaded. The chapter files are a download
// (mobile/src/features/hadith/pack.ts), checked against the same manifest.
{
  const dir = path.join(src, "hadith");
  const manifestPath = path.join(dir, "manifest.json");
  if (!existsSync(manifestPath)) fail(`missing ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const buf = readFileSync(path.join(dir, "index.json"));
  const got = sha256(buf);
  if (got !== manifest.files?.["index.json"]) fail(`hadith/index.json: sha256 ${got} does not match the manifest`);
  mkdirSync(path.join(out, "hadith"), { recursive: true });
  copyFileSync(path.join(dir, "index.json"), path.join(out, "hadith", "index.json"));
  // The manifest without its file list (the app downloads the current one).
  const { files: _files, ...meta } = manifest;
  writeFileSync(path.join(out, "hadith", "manifest.json"), JSON.stringify(meta));
  // The phrase with each prayer (ADR 0027): five excerpts cut from the checked chapter files.
  const { books } = JSON.parse(buf.toString("utf8"));
  const phrases = buildPhrases((r) => {
    const rel = `${r.book}/${r.chapter}.json`;
    const chapter = readFileSync(path.join(dir, rel));
    if (sha256(chapter) !== manifest.files?.[rel]) fail(`hadith/${rel}: sha256 does not match the manifest`);
    const h = JSON.parse(chapter.toString("utf8")).hadiths.find((x) => x.n === r.n);
    const book = books.find((b) => b.slug === r.book);
    return h && book ? { ar: h.ar, en: h.en, bookAr: book.ar, bookEn: book.en } : null;
  });
  if (phrases.length !== phraseRefs.length) fail("a prayer phrase was not found in the hadith edition");
  writeFileSync(path.join(out, "hadith", "phrases.json"), JSON.stringify(phrases));
  summary.packs["hadith-index"] = { edition: manifest.hadith.edition.edition_id, exportedAt: manifest.exportedAt, files: 1, sha256: got };
}

// Fonts (SIL OFL 1.1), checked against the Quran manifest.
const quranManifest = JSON.parse(readFileSync(path.join(src, "quran", "manifest.json"), "utf8"));
mkdirSync(path.join(out, "fonts"), { recursive: true });
for (const font of [quranManifest.font, quranManifest.textFont]) {
  const from = path.join(fontsSrc, font.file);
  if (!existsSync(from)) fail(`missing font ${from}`);
  const got = sha256(readFileSync(from));
  if (got !== font.sha256) fail(`${font.file}: sha256 ${got} does not match the manifest (${font.sha256})`);
  copyFileSync(from, path.join(out, "fonts", font.file));
  summary.packs[`font:${font.file}`] = { edition: font.version, licence: font.licence, sha256: got };
}
copyFileSync(path.join(fontsSrc, "AmiriQuran-OFL.txt"), path.join(out, "fonts", "OFL.txt"));

writeFileSync(path.join(out, "packs.json"), JSON.stringify(summary, null, 2) + "\n");
for (const [k, v] of Object.entries(summary.packs)) console.log(`${k.padEnd(28)} ${v.edition}  ${v.sha256.slice(0, 12)}`);
console.log(`build_mobile_packs: wrote ${path.relative(root, out)}`);
