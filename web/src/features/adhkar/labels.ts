import type { Dictionary } from "@/i18n/dictionaries";

type T = Dictionary["adhkar"];

export function repeatLabel(t: T, n: number, nf: Intl.NumberFormat) {
  if (n === 1) return t.repeatOnce;
  if (n === 2) return t.repeatTwice;
  return t.repeat.replace("{n}", nf.format(n));
}

export const countLabel = (t: T, n: number, nf: Intl.NumberFormat) => (n === 1 ? t.itemCountOne : t.itemCount.replace("{n}", nf.format(n)));
