import "server-only";
import type { Locale } from "@/lib/i18n";
import type mn from "./dictionaries/mn.json";

export type Dictionary = typeof mn;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  mn: () => import("./dictionaries/mn.json").then((m) => m.default),
  en: () => import("./dictionaries/en.json").then((m) => m.default),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
