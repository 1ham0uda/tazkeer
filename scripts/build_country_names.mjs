// Country names in Arabic and English for the mobile app, whose JavaScript
// engine (Hermes) has no Intl.DisplayNames. Taken from Node's built-in ICU/CLDR
// data (Unicode License v3), the same data browsers use on the website.
// Only the countries that appear in the city list are kept.
// Usage: node scripts/build_country_names.mjs
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("..", import.meta.url);
const cities = JSON.parse(readFileSync(new URL("web/public/data/cities-v1.json", root), "utf8"));
const codes = [...new Set(cities.rows.map((r) => r[4]))].sort();
const ar = new Intl.DisplayNames(["ar"], { type: "region" });
const en = new Intl.DisplayNames(["en"], { type: "region" });
const names = Object.fromEntries(codes.map((c) => [c, [ar.of(c), en.of(c)]]));
const out = {
  source: `Unicode CLDR via Node ${process.version} ICU ${process.versions.icu} (CLDR ${process.versions.cldr}), Unicode License v3`,
  names,
};
writeFileSync(new URL("packages/core/src/geo/country-names.json", root), JSON.stringify(out) + "\n");
console.log(`${codes.length} countries`);
