import { describe, expect, it } from "vitest";
import { normalizeText, parseDreamLocally } from "./localParser";
import { DreamSceneSchema, MAX_BEATS, MAX_COUNT, captionLines, normalizeScene, type DreamScene } from "./schema";

const beat = (over: Partial<DreamScene["beats"][number]> = {}): DreamScene["beats"][number] => ({
  caption: "I stand on the shore",
  biome: "sea",
  timeOfDay: "dusk",
  weather: "clear",
  camera: "dolly-in",
  objects: [{ asset: "boat", count: 1, placement: "near", scale: 1 }],
  imagePrompt: "A figure on a beach at dusk",
  ...over,
});

const scene = (over: Partial<DreamScene> = {}): DreamScene => ({
  title: "Paper birds",
  language: "en",
  mood: { primary: "wonder", intensity: 0.7 },
  tint: "amber",
  symbols: ["water"],
  beats: [beat(), beat(), beat()],
  ...over,
});

describe("normalizeScene", () => {
  it("clamps counts, scales, intensity and beat/object totals", () => {
    const raw = scene({
      mood: { primary: "fear", intensity: 4 },
      beats: Array.from({ length: 9 }, () =>
        beat({ objects: Array.from({ length: 10 }, () => ({ asset: "rock" as const, count: 40, placement: "ground" as const, scale: 12 })) }),
      ),
    });
    const out = normalizeScene(raw);
    expect(out.beats).toHaveLength(MAX_BEATS);
    expect(out.beats[0].objects).toHaveLength(6);
    expect(out.beats[0].objects[0].count).toBe(MAX_COUNT);
    expect(out.beats[0].objects[0].scale).toBe(3);
    expect(out.mood.intensity).toBe(1);
  });

  it("dedupes and lower-cases symbols", () => {
    expect(normalizeScene(scene({ symbols: ["Water", "water ", "Flying"] })).symbols).toEqual(["water", "flying"]);
  });

  it("rejects a scene with no beats", () => {
    expect(() => normalizeScene(scene({ beats: [] }))).toThrow();
  });

  it("output still matches the stored-scene schema", () => {
    expect(DreamSceneSchema.safeParse(normalizeScene(scene())).success).toBe(true);
  });

  it("rejects unknown assets at the schema level", () => {
    const bad = scene({ beats: [beat({ objects: [{ asset: "dragon" as never, count: 1, placement: "near", scale: 1 }] })] });
    expect(DreamSceneSchema.safeParse(bad).success).toBe(false);
  });
});

describe("captionLines", () => {
  it("keeps short captions on one line", () => {
    expect(captionLines("Flying")).toEqual(["Flying"]);
  });
  it("splits long captions into at most three lines without losing words", () => {
    const text = "The staircase climbs into the sky and a giant key floats above it";
    const lines = captionLines(text);
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.join(" ")).toBe(text);
  });
});

describe("normalizeText / word-start matching", () => {
  it("pads and strips punctuation", () => {
    expect(normalizeText("Далай, ус!")).toBe(" далай ус ");
  });
});

describe("parseDreamLocally", () => {
  const mn =
    "Би тэнгэрт нисээд далай дээгүүр явж байлаа. Доор нь аварга халим сэлж байв. Гэнэт шүд минь унаж эхлэв, би айсан. Тэгээд хуучин гэртээ хаалга онгойлгоод орлоо.";

  it("produces a valid Mongolian scene in order", () => {
    const out = parseDreamLocally(mn);
    expect(DreamSceneSchema.safeParse(out).success).toBe(true);
    expect(out.language).toBe("mn");
    expect(out.beats).toHaveLength(4);
    expect(out.beats[1].objects.map((o) => o.asset)).toContain("whale");
    expect(out.beats[2].objects.map((o) => o.asset)).toContain("tooth");
    expect(out.beats[2].camera).toBe("fall");
    expect(out.beats[3].biome).toBe("room");
    expect(out.mood.primary).toBe("fear");
  });

  it("does not match stems inside words (дуусав ≠ ус, гэрэл ≠ гэр)", () => {
    const out = parseDreamLocally("Бүх юм дуусав. Гэрэл асав. Хүмүүс инээж байлаа.");
    expect(out.beats.every((b) => b.biome !== "sea")).toBe(true);
    expect(out.beats.flatMap((b) => b.objects.map((o) => o.asset))).not.toContain("ger");
  });

  it("leaves an interior for an open field, and 'watching' is not a watch", () => {
    const out = parseDreamLocally("I was inside my old school. Then I stepped into a field where a wolf was watching me.");
    expect(out.beats[0].biome).toBe("room");
    expect(out.beats[1].biome).toBe("steppe");
    expect(out.beats[1].objects.map((o) => o.asset)).toEqual(["wolf"]);
  });

  it("pads short dreams to three beats and respects a mood hint", () => {
    const out = parseDreamLocally("I was walking in a forest with my dog.", "calm");
    expect(out.language).toBe("en");
    expect(out.beats.length).toBeGreaterThanOrEqual(3);
    expect(out.beats[0].biome).toBe("forest");
    expect(out.mood.primary).toBe("calm");
    expect(out.tint).toBe("sage");
  });
});
