import { z } from "zod";
import { ASSET_KEYS } from "./assets";

export const BIOMES = ["steppe", "sea", "desert", "city", "forest", "mountains", "room", "void", "sky"] as const;
export const TIMES = ["dawn", "day", "dusk", "night"] as const;
export const WEATHERS = ["clear", "fog", "rain", "snow", "storm"] as const;
export const CAMERAS = ["dolly-in", "orbit", "fly-over", "fall", "rise"] as const;
export const PLACEMENTS = ["near", "far", "floating", "ground"] as const;
export const MOODS = ["wonder", "joy", "fear", "longing", "confusion", "calm"] as const;
export const TINTS = ["paper", "amber", "rose", "sage", "slate", "ochre", "ink"] as const;
export const LANGUAGES = ["mn", "en"] as const;

export const MAX_BEATS = 6;
export const MAX_OBJECTS = 6;
export const MAX_COUNT = 8;

/**
 * Shape of a dream scene. Used both as Claude's output format and to validate
 * stored JSON. It carries no numeric/length bounds on purpose: structured
 * outputs cannot enforce them, so `normalizeScene` clamps instead of failing.
 */
export const SceneObjectSchema = z.object({
  asset: z.enum(ASSET_KEYS),
  count: z.number().describe("How many copies, 1-8"),
  placement: z.enum(PLACEMENTS),
  scale: z.number().describe("Relative size, 0.5-3, where 1 is natural size"),
});

export const BeatSchema = z.object({
  caption: z.string().describe("Short sticker caption for this moment, max ~8 words, in the dream's language"),
  biome: z.enum(BIOMES),
  timeOfDay: z.enum(TIMES),
  weather: z.enum(WEATHERS),
  camera: z.enum(CAMERAS),
  objects: z.array(SceneObjectSchema).describe("1-6 props visible in this moment"),
  imagePrompt: z.string().describe("English prompt for a later backdrop image of this moment"),
});

export const DreamSceneSchema = z.object({
  title: z.string().describe("Evocative title, max ~6 words, in the dream's language"),
  language: z.enum(LANGUAGES),
  mood: z.object({
    primary: z.enum(MOODS),
    intensity: z.number().describe("0-1"),
  }),
  tint: z.enum(TINTS),
  symbols: z.array(z.string()).describe("Up to 8 lower-case English dream symbols, e.g. water, flying, teeth"),
  beats: z.array(BeatSchema).describe("3-6 moments in the order they happen"),
});

export type SceneObject = z.infer<typeof SceneObjectSchema>;
export type Beat = z.infer<typeof BeatSchema>;
export type DreamScene = z.infer<typeof DreamSceneSchema>;
export type Mood = (typeof MOODS)[number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

function shorten(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trim()}…`;
}

/** Clamp a parsed scene into what the renderer supports. Throws if no usable beat remains. */
export function normalizeScene(raw: DreamScene): DreamScene {
  const beats = raw.beats
    .slice(0, MAX_BEATS)
    .map((b) => ({
      ...b,
      caption: shorten(b.caption, 70),
      imagePrompt: shorten(b.imagePrompt, 400),
      objects: b.objects.slice(0, MAX_OBJECTS).map((o) => ({
        ...o,
        count: Math.round(clamp(o.count, 1, MAX_COUNT)),
        scale: clamp(o.scale, 0.5, 3),
      })),
    }))
    .filter((b) => b.caption.length > 0);

  if (beats.length === 0) throw new Error("Scene has no beats");

  return {
    ...raw,
    title: shorten(raw.title, 60),
    mood: { primary: raw.mood.primary, intensity: clamp(raw.mood.intensity, 0, 1) },
    symbols: [...new Set(raw.symbols.map((s) => s.toLowerCase().trim()).filter(Boolean))].slice(0, 8),
    beats,
  };
}

/** Split a caption into 1-3 roughly balanced lines for sticker typography. */
export function captionLines(caption: string, maxLines = 3): string[] {
  const words = caption.split(/\s+/).filter(Boolean);
  if (words.length <= 2) return [caption];
  const lines = Math.min(maxLines, Math.ceil(caption.length / 14));
  const target = caption.length / lines;
  const out: string[] = [];
  let current = "";
  for (const word of words) {
    if (current && (current + " " + word).length > target && out.length < lines - 1) {
      out.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) out.push(current);
  return out;
}
