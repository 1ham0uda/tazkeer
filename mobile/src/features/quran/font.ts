// Amiri Quran (SIL OFL 1.1), the same font as the website, loaded in the root layout.
export const QURAN_FONT = "AmiriQuran";
export const ARABIC_FONT = "Amiri";
/** Ayah numbers are display annotations, kept outside the text (as on the website). */
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });
export const ayahMarker = (n: number) => `﴿${arNum.format(n)}﴾`;
