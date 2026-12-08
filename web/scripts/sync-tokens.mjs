// Copies the Warm Archive token draft from design/identity into the web app.
// design/identity/tokens/tazkeer-theme.css stays the source of truth;
// tests/tokens.test.ts fails if the copy drifts.
import { copyFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../../design/identity/tokens/tazkeer-theme.css", import.meta.url));
const dest = fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url));
copyFileSync(src, dest);
console.log(`Copied ${src} -> ${dest}`);
