/** Choosing, filling and remembering the guide. Pure: each surface brings its own storage and screen. */
import { sections, type Section, type Step, type Surface, type Task } from "./content";
import { TIPS_A_DAY, type GuideState } from "./state";

export type Locale = "ar" | "en";
const onSurface = (x: { on?: Surface }, surface: Surface) => !x.on || x.on === surface;

/** The sections of one surface, with only its tasks and steps. */
export function guideFor(surface: Surface): Section[] {
  return sections
    .filter((x) => onSurface(x, surface))
    .map((x) => ({ ...x, tasks: x.tasks.filter((t) => onSurface(t, surface)).map((t) => ({ ...t, steps: t.steps.filter((st) => onSurface(st, surface)) })) }))
    .filter((x) => x.tasks.length > 0);
}

/** The text of a dictionary key such as "quran.reader.listen", or null. */
export function lookup(dict: unknown, key: string): string | null {
  let v: unknown = dict;
  for (const k of key.split(".")) v = v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined;
  return typeof v === "string" ? v : null;
}

/** Puts the interface's own button names, in quotation marks, in place of {keys}. */
export function fillStep(step: Pick<Step, "ar" | "en">, dict: unknown, locale: Locale): string {
  const text = step[locale].replace(/\{([\w.]+)\}/g, (_, key: string) => {
    // A label's own number or name ("Continue from page {p}") is not known here.
    const label = (lookup(dict, key) ?? "").replace(/\{\w+\}/g, "…").replace(/[.:؟?]$/, "");
    return locale === "ar" ? `«${label}»` : `“${label}”`;
  });
  return text;
}

export type GuideTask = { id: string; section: string; title: string; steps: string[]; note: string | null; go: string | null; tip: string | null };
export type GuideSection = { id: string; icon: Section["icon"]; title: string; tasks: GuideTask[] };

/** The guide of one surface as plain text in one language. */
export function buildGuide(surface: Surface, dict: unknown, locale: Locale): GuideSection[] {
  return guideFor(surface).map((x) => ({
    id: x.id,
    icon: x.icon,
    title: x.title[locale],
    tasks: x.tasks.map((t: Task) => ({
      id: t.id,
      section: x.id,
      title: t.title[locale],
      steps: t.steps.map((st) => fillStep(st, dict, locale)),
      note: t.note && onSurface(t.note, surface) ? fillStep(t.note, dict, locale) : null,
      go: t.go?.[surface] ?? null,
      tip: t.tip?.[locale] ?? null,
    })),
  }));
}

const fold = (v: string) => v.toLowerCase().replace(/[ً-ٰٟـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

/** Every word typed must appear in the task (or its section's name). */
export function searchGuide(guide: GuideSection[], query: string): GuideSection[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return guide;
  return guide
    .map((x) => ({
      ...x,
      tasks: x.tasks.filter((t) => {
        const hay = fold([x.title, t.title, ...t.steps, t.note ?? "", t.tip ?? ""].join(" "));
        return words.every((w) => hay.includes(w));
      }),
    }))
    .filter((x) => x.tasks.length > 0);
}

/** The next tip for this page: its own section first, then the others, in order; null when today's are done. */
export function nextTip(guide: GuideSection[], section: string | null, s: GuideState, today: string): GuideTask | null {
  if (!s.auto || (s.day === today && s.count >= TIPS_A_DAY)) return null;
  const all = guide.flatMap((x) => x.tasks).filter((t) => t.tip && !s.used.includes(t.id));
  if (!all.length) return null;
  const fresh = all.filter((t) => !s.tips.includes(t.id));
  const pool = fresh.length ? fresh : all;
  return pool.find((t) => t.section === section) ?? pool[0];
}

/** Records a shown tip; starts the list again once every one has been seen. */
export function withTip(guide: GuideSection[], s: GuideState, id: string, today: string): GuideState {
  const left = guide.flatMap((x) => x.tasks).filter((t) => t.tip && !s.used.includes(t.id) && !s.tips.includes(t.id));
  return { ...s, tips: left.length ? [...s.tips.filter((x) => x !== id), id] : [id], day: today, count: s.day === today ? s.count + 1 : 1 };
}
