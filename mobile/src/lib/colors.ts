// Warm Archive theme (fixed by the owner). Source of truth:
// design/identity/tokens/tazkeer-palette.json, the same file the website uses.
import palette from "../../../design/identity/tokens/tazkeer-palette.json";

type Mode = (typeof palette.modes)["light"];
export type Colors = { [K in keyof Mode as CamelCase<K & string>]: string };
type CamelCase<S extends string> = S extends `${infer A}-${infer B}` ? `${A}${Capitalize<CamelCase<B>>}` : S;

const camel = (mode: Mode) =>
  Object.fromEntries(Object.entries(mode).map(([k, v]) => [k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v])) as Colors;

export const themes = { light: camel(palette.modes.light), dark: camel(palette.modes.dark) } as const;
