import "server-only";
import { DreamInterpretError, interpretDream } from "@/lib/ai/interpretDream";
import { claimQueuedDream, saveScene, setDreamStatus } from "@/lib/dreams";
import { MOODS, type Mood } from "@/lib/scene/schema";

/**
 * Turn a queued dream into a stored scene. Runs in-process via `after()` for
 * now; each step is a plain function so it can move into an Inngest function
 * (with per-step retries) without changes. Phase 2 adds moderation and
 * backdrop-image steps between parse and save.
 */
export async function processDream(id: string): Promise<void> {
  const dream = await claimQueuedDream(id);
  if (!dream) return;

  try {
    const mood = (MOODS as readonly string[]).includes(dream.mood ?? "") ? (dream.mood as Mood) : null;
    const { scene, model } = await interpretDream(dream.rawText, mood);
    await saveScene(id, scene, model);
    await setDreamStatus(id, "ready");
  } catch (error) {
    const code = error instanceof DreamInterpretError ? error.code : "internal";
    console.error(`[pipeline] dream ${id} failed (${code}):`, error);
    await setDreamStatus(id, "failed", code);
  }
}
