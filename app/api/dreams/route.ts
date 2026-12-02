import { after, type NextRequest } from "next/server";
import { z } from "zod";
import { createDream } from "@/lib/dreams";
import { ensureOwnerHash } from "@/lib/owner";
import { processDream } from "@/lib/pipeline";
import { takeToken } from "@/lib/rateLimit";
import { VISIBILITIES } from "@/lib/db/schema";
import { MOODS } from "@/lib/scene/schema";
import { MAX_DREAM_CHARS, MIN_DREAM_CHARS } from "@/lib/limits";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAILY_LIMIT = 10;

const Body = z.object({
  text: z.string().trim().min(MIN_DREAM_CHARS).max(MAX_DREAM_CHARS),
  dreamedAt: z.iso.date(),
  mood: z.enum(MOODS).nullable(),
  visibility: z.enum(VISIBILITIES),
});

const cyrillicShare = (text: string) => {
  const cyr = (text.match(/[Ѐ-ӿ]/g) ?? []).length;
  const lat = (text.match(/[a-z]/gi) ?? []).length;
  return cyr >= lat ? "mn" : "en";
};

export async function POST(request: NextRequest) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid", issues: parsed.error.issues.map((i) => i.path.join(".")) }, { status: 400 });
  }

  const ownerHash = await ensureOwnerHash();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  for (const key of [`owner:${ownerHash}`, `ip:${ip}`]) {
    const limit = takeToken(key, DAILY_LIMIT, DAY_MS);
    if (!limit.ok) {
      return Response.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
    }
  }

  const { text, dreamedAt, mood, visibility } = parsed.data;
  const dream = await createDream({ ownerHash, rawText: text, language: cyrillicShare(text), mood, visibility, dreamedAt });

  after(() => processDream(dream.id));

  return Response.json({ id: dream.id, status: dream.status }, { status: 201 });
}
