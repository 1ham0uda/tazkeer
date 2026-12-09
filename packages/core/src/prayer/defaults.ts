import data from "./country-defaults.json";
import { isMethodKey, type MadhabKey, type MethodKey } from "./methods";

export type CountryDefault = {
  method: MethodKey;
  madhab: MadhabKey;
  /** How the default was chosen; see data/regional-profiles/prayer-method-defaults.v0.json. */
  basis: string;
  validation: string;
};

const FALLBACK: CountryDefault = {
  method: "MuslimWorldLeague",
  madhab: "shafi",
  basis: "global_fallback",
  validation: "calculated_estimate",
};

const entries = data.entries as Record<string, { method: string; madhab: string; basis: string; validation: string }>;

export function countryDefault(countryCode: string | null | undefined): CountryDefault {
  const entry = countryCode ? entries[countryCode.toUpperCase()] : undefined;
  if (!entry || !isMethodKey(entry.method)) return FALLBACK;
  return {
    method: entry.method,
    madhab: entry.madhab.toLowerCase() === "hanafi" ? "hanafi" : "shafi",
    basis: entry.basis,
    validation: entry.validation,
  };
}

export const countryDefaultsVersion = `${data.dataset} v${data.version}`;
