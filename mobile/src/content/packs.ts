// What scripts/build_mobile_packs.mjs put in this build, for the sources screen.
export type PackInfo = { edition: string; exportedAt?: string; files?: number; licence?: string; sha256: string };
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
export const packs = () => require("../../content/packs.json") as { builtAt: string; packs: Record<string, PackInfo> };
