import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ASSET_DESCRIPTIONS, ASSET_KEYS } from "@/lib/scene/assets";
import { parseDreamLocally } from "@/lib/scene/localParser";
import {
  BIOMES,
  CAMERAS,
  DreamSceneSchema,
  normalizeScene,
  type DreamScene,
  type Mood,
} from "@/lib/scene/schema";

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";

/** Raised with a short, user-safe code; the pipeline stores `code` on the dream. */
export class DreamInterpretError extends Error {
  constructor(
    public code: "refused" | "unparseable" | "incomplete" | "upstream",
    message: string,
  ) {
    super(message);
  }
}

export type Interpretation = { scene: DreamScene; model: string };

/** Which interpreter runs: Claude when credentials exist, else the local keyword parser. */
export function interpreterMode(): "claude" | "local" {
  const forced = process.env.DREAM_PARSER;
  if (forced === "local" || forced === "claude") return forced;
  return process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? "claude" : "local";
}

// Frozen system prompt: no per-request values, so it stays cacheable.
const SYSTEM_PROMPT = `You are the scene director for Astralune, a website where people write down a dream and then walk through it as a low-poly 3D world drawn in a sepia, paper-and-ink style.

You receive the dreamer's own account. Turn it into a scene description the renderer can build.

How to work:
- Stay faithful to the dream. Keep its order of events, its places, and its strangeness. Do not add plot, morals, or interpretation.
- Split the dream into 3 to 6 beats, one per distinct moment or place. A very short dream still gets 3 beats: the arrival, the core image, and how it ended or faded.
- Write the title and every caption in the dream's own language (Mongolian dreams get Mongolian captions in Cyrillic). Captions are short sticker text, at most about 8 words, in the dreamer's voice, present tense.
- Choose props only from the catalog below, picking the closest match. If nothing fits a thing in the dream, leave it out rather than forcing a wrong prop. Use 1 to 6 props per beat.
- placement: "near" is in the foreground, "far" is on the horizon, "floating" hangs in the air, "ground" is scattered around the scene.
- scale: 1 is natural size. Use larger values (2 to 3) for things that felt huge or important in the dream.
- biome options: ${BIOMES.join(", ")}. "room" is any interior. "void" is darkness or an undefined space. "sky" is being high in the air or flying.
- camera options: ${CAMERAS.join(", ")}. Match the motion the dreamer describes: falling uses "fall", flying uses "fly-over", climbing uses "rise", searching or being surrounded uses "orbit", walking toward something uses "dolly-in".
- tint colours the whole dream: paper (neutral), amber (warm, wondrous), rose (tender, sad), sage (calm, green), slate (cold, uneasy), ochre (bright, joyful), ink (dark, frightening).
- symbols: common dream symbols present, as lower-case English words.
- imagePrompt: one English sentence describing the beat visually, for a later illustration. No style words; the style is added separately.

Prop catalog:
${ASSET_KEYS.map((k) => `- ${k}: ${ASSET_DESCRIPTIONS[k]}`).join("\n")}`;

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

async function interpretWithClaude(text: string, moodHint: Mood | null): Promise<Interpretation> {
  const userContent = [
    moodHint ? `The dreamer says the dream felt like: ${moodHint}.` : null,
    "<dream>",
    text,
    "</dream>",
  ]
    .filter(Boolean)
    .join("\n");

  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: CLAUDE_MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: userContent }],
      output_config: { effort: "medium", format: betaZodOutputFormat(DreamSceneSchema) },
    });
  } catch (error) {
    if (error instanceof Anthropic.APIError) {
      throw new DreamInterpretError("upstream", `Claude API ${error.status ?? "?"}: ${error.message}`);
    }
    // Missing credentials (thrown as a plain Error by the client), network failures, timeouts.
    throw new DreamInterpretError("upstream", `Claude call failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (response.stop_reason === "refusal") {
    throw new DreamInterpretError("refused", `Refused (${response.stop_details?.category ?? "unknown"})`);
  }
  if (response.stop_reason === "max_tokens") {
    throw new DreamInterpretError("incomplete", "Output hit max_tokens");
  }
  if (!response.parsed_output) {
    throw new DreamInterpretError("unparseable", "No parsed output");
  }
  return { scene: normalizeScene(response.parsed_output), model: response.model };
}

export async function interpretDream(text: string, moodHint: Mood | null): Promise<Interpretation> {
  if (interpreterMode() === "local") {
    return { scene: parseDreamLocally(text, moodHint), model: "local-keywords" };
  }
  return interpretWithClaude(text, moodHint);
}
