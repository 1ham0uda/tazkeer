import type { StaticImageData } from "next/image";
import credits from "@/assets/images/credits.json";
import adhkar from "@/assets/images/adhkar-tasbih-carnelian.jpg";
import hadith from "@/assets/images/hadith-al-azhar-courtyard.jpg";
import hero from "@/assets/images/hero-kaaba-mecca.jpg";
import hijri from "@/assets/images/hijri-crescent-dusk.jpg";
import names from "@/assets/images/names-lantern-crescent.jpg";
import prayer from "@/assets/images/prayer-new-mosque-istanbul.jpg";
import qibla from "@/assets/images/qibla-sossusvlei-dune.jpg";
import quran from "@/assets/images/quran-kairouan-arches.jpg";

// Every image shown on the site must have an entry in credits.json
// (tests/images.test.ts enforces this). Decorative images use empty alt text.
export type ImageCredit = (typeof credits)[number];
export type ImageSlot = "hero" | "prayer" | "qibla" | "quran" | "hadith" | "adhkar" | "names" | "hijri";

export const images: Record<ImageSlot, StaticImageData> = { hero, prayer, qibla, quran, hadith, adhkar, names, hijri };

export const imageCredits: readonly ImageCredit[] = credits;
