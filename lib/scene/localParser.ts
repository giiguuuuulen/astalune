import { ASSET_KEYS, ASSET_KEYWORDS, type AssetKey } from "./assets";
import {
  normalizeScene,
  type Beat,
  type DreamScene,
  type Mood,
} from "./schema";

/**
 * Keyword-based dream interpreter. Used in development when no Claude
 * credentials are configured, so the full write → 3D flow works offline.
 * It is deliberately simple; Claude is the real interpreter.
 */

type Rule<T> = { value: T; words: string[] };

const BIOME_RULES: Rule<Beat["biome"]>[] = [
  { value: "sea", words: ["далай", "тэнгис", "нуур", "ус ", "усан", "усанд", "усны", "sea", "ocean", "lake", "river", "water", "beach"] },
  { value: "desert", words: ["цөл", "говь", "элс", "desert", "sand", "dune"] },
  { value: "city", words: ["хот", "гудамж", "зам", "city", "street", "road", "town"] },
  { value: "forest", words: ["ой ", "ойд", "ойн", "ойгоор", "модод", "forest", "woods", "jungle"] },
  { value: "mountains", words: ["уул", "хад", "mountain", "cliff", "hill"] },
  { value: "room", words: ["өрөө", "дотор", "сургууль", "коридор", "гэрт", "гэртээ", "байшинд", "room", "at home", "inside", "school", "hallway", "corridor"] },
  { value: "sky", words: ["тэнгэр", "нис", "агаар", "sky", "fly", "flying", "air "] },
  { value: "steppe", words: ["тал ", "талбай", "хээр", "field", "meadow", "grassland", "plain"] },
  { value: "void", words: ["харанхуй", "хоосон", "орон зай", "dark", "darkness", "void", "nothing", "empty"] },
];

const TIME_RULES: Rule<Beat["timeOfDay"]>[] = [
  { value: "night", words: ["шөнө", "харанхуй", "сар ", "сарны", "night", "moon", "dark"] },
  { value: "dawn", words: ["үүр", "өглөө", "dawn", "morning", "sunrise"] },
  { value: "dusk", words: ["орой", "үдэш", "нар жар", "dusk", "evening", "sunset"] },
];

const WEATHER_RULES: Rule<Beat["weather"]>[] = [
  { value: "storm", words: ["шуурга", "аянга", "storm", "thunder", "lightning"] },
  { value: "rain", words: ["бороо", "rain"] },
  { value: "snow", words: ["цас", "snow"] },
  { value: "fog", words: ["манан", "бүрхэг", "fog", "mist", "haze"] },
];

const CAMERA_RULES: Rule<Beat["camera"]>[] = [
  { value: "fall", words: ["уна", "живж", "fall", "falling", "drop", "sink"] },
  { value: "fly-over", words: ["нис", "fly", "flying", "soar"] },
  { value: "rise", words: ["өгсө", "дээш", "авир", "climb", "rise", "up "] },
  { value: "orbit", words: ["эргэ", "тойр", "circle", "around", "spin"] },
];

const MOOD_RULES: Rule<Mood>[] = [
  { value: "fear", words: ["айсан", "айж", "айх", "аймшиг", "хөөж", "зугт", "afraid", "scared", "fear", "chase", "run away", "nightmare"] },
  { value: "joy", words: ["баяр", "инээ", "аз жаргал", "happy", "joy", "laugh"] },
  { value: "longing", words: ["санаг", "үгүйл", "нулимс", "уйл", "miss", "longing", "cry", "tears"] },
  { value: "confusion", words: ["төөр", "ойлгохгүй", "хачин", "lost", "confused", "strange", "weird"] },
  { value: "calm", words: ["тайван", "амар", "calm", "peace", "quiet"] },
];

const SYMBOL_BY_ASSET: Partial<Record<AssetKey, string>> = {
  tooth: "teeth",
  key: "key",
  door: "door",
  stairs: "stairs",
  snake: "snake",
  wolf: "pursuit",
  mirror: "mirror",
  clock: "time",
  house: "home",
  ger: "home",
};

const TINT_BY_MOOD: Record<Mood, DreamScene["tint"]> = {
  wonder: "amber",
  joy: "ochre",
  fear: "ink",
  longing: "rose",
  confusion: "slate",
  calm: "sage",
};

/**
 * Lower-case, punctuation → spaces, padded with spaces. Keywords are matched at
 * word starts (" " + stem), which suits Mongolian's suffixing grammar: "далайд"
 * matches "далай", but "дуусав" does not match "ус". A stem ending in a space
 * only matches the whole word.
 */
export function normalizeText(text: string) {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
}

const has = (text: string, word: string) => text.includes(` ${word}`);

function firstMatch<T>(text: string, rules: Rule<T>[]): T | null {
  for (const rule of rules) if (rule.words.some((w) => has(text, w))) return rule.value;
  return null;
}

function splitMoments(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  if (sentences.length <= 1) {
    // One long sentence: cut on commas / "and then" so there is still a sequence.
    const parts = text.split(/,|\bтэгээд\b|\band then\b|\bthen\b/i).map((s) => s.trim()).filter((s) => s.length > 2);
    return parts.length ? parts : [text.trim()];
  }
  return sentences;
}

/** Merge or trim moments to between 3 and 6, keeping order. */
function groupMoments(moments: string[]): string[] {
  if (moments.length > 6) {
    const size = Math.ceil(moments.length / 6);
    const grouped: string[] = [];
    for (let i = 0; i < moments.length; i += size) grouped.push(moments.slice(i, i + size).join(" "));
    return grouped;
  }
  return moments;
}

function detectLanguage(text: string): DreamScene["language"] {
  const cyrillic = (text.match(/[Ѐ-ӿ]/g) ?? []).length;
  const latin = (text.match(/[a-z]/gi) ?? []).length;
  return cyrillic >= latin ? "mn" : "en";
}

export function parseDreamLocally(text: string, moodHint?: Mood | null): DreamScene {
  const lower = normalizeText(text);
  const language = detectLanguage(text);
  const moments = groupMoments(splitMoments(text));
  const mood = moodHint ?? firstMatch(lower, MOOD_RULES) ?? "wonder";

  let lastBiome: Beat["biome"] = "steppe";
  let lastTime: Beat["timeOfDay"] = firstMatch(lower, TIME_RULES) ?? "dusk";
  const symbols = new Set<string>();

  const beats: Beat[] = moments.map((moment, i) => {
    const m = normalizeText(moment);
    lastBiome = firstMatch(m, BIOME_RULES) ?? lastBiome;
    lastTime = firstMatch(m, TIME_RULES) ?? lastTime;
    if (lastBiome === "sky") symbols.add("flying");
    if (lastBiome === "sea") symbols.add("water");

    const assets = ASSET_KEYS.filter((key) => ASSET_KEYWORDS[key].some((w) => has(m, w)));
    // "шар шувуу" also contains "шувуу": prefer the more specific owl.
    const unique = assets.includes("owl") ? assets.filter((a) => a !== "bird") : assets;
    unique.forEach((a) => SYMBOL_BY_ASSET[a] && symbols.add(SYMBOL_BY_ASSET[a]!));

    const objects: Beat["objects"] = unique.slice(0, 5).map((asset, j) => ({
      asset,
      count: asset === "crowd" ? 1 : asset === "pine" || asset === "tree" || asset === "bird" ? 5 : 1,
      placement: asset === "bird" || asset === "star" || asset === "cloud" ? "floating" : j === 0 ? "near" : "ground",
      scale: asset === "key" || asset === "tooth" || asset === "clock" ? 2.2 : 1,
    }));
    if (objects.length === 0) objects.push({ asset: i === 0 ? "person" : "rock", count: i === 0 ? 1 : 3, placement: i === 0 ? "near" : "ground", scale: 1 });

    return {
      caption: moment,
      biome: lastBiome,
      timeOfDay: lastTime,
      weather: firstMatch(m, WEATHER_RULES) ?? (mood === "fear" ? "fog" : "clear"),
      camera: firstMatch(m, CAMERA_RULES) ?? (i === 0 ? "dolly-in" : i % 2 ? "orbit" : "dolly-in"),
      objects,
      imagePrompt: moment,
    };
  });

  // Pad very short dreams to three beats so the scroll journey has shape.
  while (beats.length < 3) {
    const last = beats[beats.length - 1];
    beats.push({ ...last, caption: language === "mn" ? "…тэгээд бүх юм бүдгэрэв" : "…and then it all faded", camera: "rise", weather: "fog" });
  }

  const firstWords = moments[0].split(/\s+/).slice(0, 5).join(" ");
  return normalizeScene({
    title: firstWords,
    language,
    mood: { primary: mood, intensity: 0.6 },
    tint: TINT_BY_MOOD[mood],
    symbols: [...symbols],
    beats,
  });
}
