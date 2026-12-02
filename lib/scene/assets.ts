/**
 * The fixed set of 3D props a dream scene can use. Claude may only pick from
 * these keys (enforced by the output schema); the renderer has one low-poly
 * component per key, and the local parser maps keywords onto them.
 */
export const ASSET_KEYS = [
  // people
  "person",
  "child",
  "crowd",
  // animals
  "owl",
  "bird",
  "fish",
  "whale",
  "horse",
  "camel",
  "dog",
  "wolf",
  "snake",
  // nature
  "tree",
  "pine",
  "flower",
  "rock",
  "cloud",
  // structures
  "ger",
  "house",
  "tower",
  "door",
  "stairs",
  "bridge",
  // vehicles
  "boat",
  "car",
  // objects
  "key",
  "tooth",
  "clock",
  "mirror",
  "lamp",
  "book",
  "star",
] as const;

export type AssetKey = (typeof ASSET_KEYS)[number];

/** One-line English description used in the model prompt. */
export const ASSET_DESCRIPTIONS: Record<AssetKey, string> = {
  person: "a single adult human figure (anyone: stranger, friend, parent, the dreamer)",
  child: "a small child figure",
  crowd: "a cluster of several people",
  owl: "an owl",
  bird: "a generic flying bird (crow, eagle, seagull, any bird)",
  fish: "a fish",
  whale: "a whale or any huge sea creature",
  horse: "a horse",
  camel: "a two-humped camel",
  dog: "a dog or similar small pet",
  wolf: "a wolf or any threatening wild animal",
  snake: "a snake",
  tree: "a leafy tree",
  pine: "a pine or fir tree",
  flower: "a flower",
  rock: "a boulder or stone",
  cloud: "a cloud",
  ger: "a Mongolian ger (yurt)",
  house: "a house or building with a pitched roof",
  tower: "a tall tower",
  door: "a free-standing door or doorway",
  stairs: "a flight of stairs",
  bridge: "a bridge",
  boat: "a boat or ship",
  car: "a car or any road vehicle",
  key: "a large key",
  tooth: "a tooth",
  clock: "a clock",
  mirror: "a mirror",
  lamp: "a lamp or light source",
  book: "an open book or letter",
  star: "a glowing star",
};

/** Keyword stems (lower-case) per asset for the local parser, Mongolian and English. */
export const ASSET_KEYWORDS: Record<AssetKey, string[]> = {
  person: ["хүн", "эмэгтэй", "эрэгтэй", "ээж", "аав", "найз", "багш", "охин", "залуу", "person", "man ", "men ", "woman", "women", "mother", "father", "friend", "teacher", "stranger"],
  child: ["хүүхэд", "нялх", "дүү", "child", "kid", "baby", "boy", "girl"],
  crowd: ["хүмүүс", "олон хүн", "цугласан", "crowd", "people", "everyone"],
  owl: ["шар шувуу", "owl"],
  bird: ["шувуу", "хэрээ", "бүргэд", "цахлай", "bird", "crow", "raven", "eagle", "seagull"],
  fish: ["загас", "fish"],
  whale: ["халим", "аварга амьтан", "whale", "monster"],
  horse: ["морь", "мори", "адуу", "horse"],
  camel: ["тэмээ", "camel"],
  dog: ["нохой", "гөлөг", "муур", "dog", "puppy", "cat "],
  wolf: ["чоно", "араатан", "баавгай", "wolf", "bear", "beast"],
  snake: ["могой", "snake", "serpent"],
  tree: ["мод", "tree"],
  pine: ["нарс", "шинэс", "pine", "fir "],
  flower: ["цэцэг", "flower", "rose"],
  rock: ["чулуу", "хад", "rock", "stone", "boulder"],
  cloud: ["үүл", "cloud"],
  ger: ["гэр ", "гэрт", "гэрээс", "гэрийн", "гэрлүү", "ger", "yurt"],
  house: ["байшин", "байр", "сургууль", "house", "home", "building", "school"],
  tower: ["цамхаг", "tower"],
  door: ["хаалга", "door", "gate"],
  stairs: ["шат", "stairs", "staircase", "ladder"],
  bridge: ["гүүр", "bridge"],
  boat: ["завь", "усан онгоц", "boat", "ship"],
  car: ["машин", "автобус", "car ", "cars", "bus ", "truck"],
  key: ["түлхүүр", "key ", "keys"],
  tooth: ["шүд", "tooth", "teeth"],
  clock: ["бугуйн цаг", "ханын цаг", "цагийн зүү", "clock", "wristwatch"],
  mirror: ["толь", "mirror"],
  lamp: ["дэнлүү", "чийдэн", "гэрэл", "лаа ", "lamp", "light", "candle"],
  book: ["ном", "захидал", "book", "letter"],
  star: ["од ", "одод", "одон", "star"],
};
