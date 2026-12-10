// The first counter is made with the default name in the language of the
// moment ("تسبيح" or "Tasbih") and keeps it when the language changes or the
// list syncs to another device. While it still has a default name, it is
// shown with the default name of the current language; a name the user typed
// is shown as typed.
import ar from "../i18n/ar.json";
import en from "../i18n/en.json";

const DEFAULTS = new Set([ar.tasbih.defaultLabel, en.tasbih.defaultLabel]);

export function counterLabel(item: { id: string; label: string }, defaultLabel: string): string {
  return item.id === "main" && DEFAULTS.has(item.label.trim()) ? defaultLabel : item.label;
}
