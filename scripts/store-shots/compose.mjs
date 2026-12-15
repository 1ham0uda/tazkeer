#!/usr/bin/env node
// Composes store screenshots: a raw simulator screenshot inside a device frame,
// with an Arabic or English caption above it, in the Warm Archive colours.
// Rendered by headless Chrome at the exact size each store asks for.
//
//   node scripts/store-shots/compose.mjs <raw-dir> <out-dir>
//
// <raw-dir> holds the simulator screenshots named <shot>-<lang>-<device>.png
// (device: iphone or ipad), as listed in shots.json next to this file. A shot
// with "devices" is used only for those devices.
// Output: <out-dir>/<target>/<lang>/<nn>-<shot>.png for each target below.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [rawDir, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
if (!rawDir || !outDir) {
  console.error("usage: compose.mjs <raw-dir> <out-dir>");
  process.exit(1);
}
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const { shots } = JSON.parse(readFileSync(path.join(here, "shots.json"), "utf8"));

// Sizes from the App Store Connect and Play Console specifications (docs/18 §7).
const targets = [
  { name: "app-store-iphone-6.9", device: "iphone", w: 1320, h: 2868 },
  { name: "app-store-ipad-13", device: "ipad", w: 2064, h: 2752 },
  // Google Play: the long side may be at most twice the short side.
  { name: "google-play-phone", device: "iphone", w: 1284, h: 2568 },
];

const html = ({ w, h, device }, lang, shot, img) => {
  const dark = shot.dark === true;
  const rtl = lang === "ar";
  const phoneW = device === "ipad" ? 0.8 * w : 0.76 * w;
  const radius = device === "ipad" ? 0.035 * phoneW : 0.11 * phoneW;
  const bezel = device === "ipad" ? 0.012 * w : 0.016 * w;
  return `<!doctype html><html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
  body{font-family:${rtl ? '"SF Arabic","Geeza Pro","Noto Sans Arabic"' : '-apple-system,"SF Pro Display","Helvetica Neue"'},sans-serif;
    background:${
      dark
        ? "radial-gradient(90% 60% at 80% 0%, rgb(189 146 120 / .35), transparent 60%), linear-gradient(165deg,#503c4b,#30252d)"
        : "radial-gradient(90% 55% at 85% 0%, rgb(189 146 120 / .30), transparent 62%), linear-gradient(170deg,#f6f1ec,#e8ddd4)"
    };
    color:${dark ? "#f3ede7" : "#30252d"};display:flex;flex-direction:column;align-items:center}
  .cap{box-sizing:border-box;width:100%;padding:${0.075 * h}px ${0.08 * w}px 0;text-align:center}
  h1{margin:0;font-size:${(device === "ipad" ? 0.056 : 0.075) * w}px;line-height:1.25;font-weight:800;letter-spacing:${rtl ? 0 : -0.01}em}
  p{margin:${0.012 * h}px 0 0;font-size:${(device === "ipad" ? 0.03 : 0.041) * w}px;line-height:1.45;opacity:.82;font-weight:500}
  .phone{margin-top:${0.045 * h}px;width:${phoneW}px;border-radius:${radius}px;border:${bezel}px solid ${dark ? "#1d161b" : "#30252d"};
    box-shadow:0 ${0.02 * w}px ${0.06 * w}px rgb(48 37 45 / .35);overflow:hidden;background:#000;flex-shrink:0}
  .phone img{display:block;width:100%}
  </style></head><body><div class="cap"><h1>${shot[lang].title}</h1><p>${shot[lang].sub}</p></div>
  <div class="phone"><img src="${pathToFileURL(img).href}"></div></body></html>`;
};

let made = 0;
for (const t of targets) {
  for (const lang of ["ar", "en"]) {
    const dir = path.join(outDir, t.name, lang);
    mkdirSync(dir, { recursive: true });
    let n = 0;
    shots.forEach((shot) => {
      if (shot.devices && !shot.devices.includes(t.device)) return;
      n++; // counted even when its raw image is missing, so a partial run keeps the numbers
      const img = path.join(rawDir, `${shot.id}-${lang}-${t.device}.png`);
      if (!existsSync(img)) return console.warn(`missing ${path.basename(img)}`);
      const page = path.join(dir, `.${shot.id}.html`);
      writeFileSync(page, html(t, lang, shot, img));
      const out = path.join(dir, `${String(n).padStart(2, "0")}-${shot.id}.png`);
      execFileSync(CHROME, [
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--allow-file-access-from-files",
        `--window-size=${t.w},${t.h}`,
        `--screenshot=${out}`,
        pathToFileURL(page).href,
      ], { stdio: "ignore" });
      execFileSync("rm", [page]);
      made++;
    });
  }
}
console.log(`made ${made} images in ${outDir}`);
