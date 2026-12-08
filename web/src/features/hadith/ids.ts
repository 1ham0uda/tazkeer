/** Stable hadith content ID used by the tracker and shared with the mobile app: `<book>:<number in this edition>`. */
export const hadithId = (slug: string, n: number) => `${slug}:${n}`;

export const BOOK_SLUGS = ["bukhari", "muslim", "nasai", "abudawud", "tirmidhi", "ibnmajah"] as const;
