import "server-only";
import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { dreamScenes, dreams, type DreamRow, type DreamStatus, type Visibility } from "@/lib/db/schema";
import type { DreamScene } from "@/lib/scene/schema";

const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** 12 unambiguous base-57 characters (~70 bits): unguessable share links. */
function newDreamId() {
  const bytes = randomBytes(12);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export type NewDream = {
  ownerHash: string;
  rawText: string;
  language: "mn" | "en";
  mood: string | null;
  visibility: Visibility;
  dreamedAt: string;
};

export async function createDream(input: NewDream): Promise<DreamRow> {
  const db = await getDb();
  const [row] = await db
    .insert(dreams)
    .values({ ...input, id: newDreamId() })
    .returning();
  return row;
}

export async function getDream(id: string): Promise<DreamRow | null> {
  const db = await getDb();
  const [row] = await db.select().from(dreams).where(eq(dreams.id, id)).limit(1);
  return row ?? null;
}

/** Atomically move a queued dream to processing; null if someone else already took it. */
export async function claimQueuedDream(id: string): Promise<DreamRow | null> {
  const db = await getDb();
  const [row] = await db
    .update(dreams)
    .set({ status: "processing", error: null, updatedAt: new Date() })
    .where(and(eq(dreams.id, id), eq(dreams.status, "queued")))
    .returning();
  return row ?? null;
}

export async function setDreamStatus(id: string, status: DreamStatus, error: string | null = null) {
  const db = await getDb();
  await db.update(dreams).set({ status, error, updatedAt: new Date() }).where(eq(dreams.id, id));
}

export async function latestScene(dreamId: string) {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(dreamScenes)
    .where(eq(dreamScenes.dreamId, dreamId))
    .orderBy(desc(dreamScenes.version))
    .limit(1);
  return row ?? null;
}

export async function saveScene(dreamId: string, scene: DreamScene, model: string) {
  const db = await getDb();
  const previous = await latestScene(dreamId);
  await db.insert(dreamScenes).values({ dreamId, scene, model, version: (previous?.version ?? 0) + 1 });
}

/** Private dreams are visible only to the device that wrote them. */
export function canView(dream: DreamRow, ownerHash: string | null) {
  return dream.visibility !== "private" || (ownerHash !== null && ownerHash === dream.ownerHash);
}

export const isOwner = (dream: DreamRow, ownerHash: string | null) => ownerHash !== null && ownerHash === dream.ownerHash;

/** What the viewer page and the JSON endpoint expose. Never includes owner_hash. */
export type PublicDream = {
  id: string;
  status: DreamStatus;
  error: string | null;
  visibility: Visibility;
  language: string;
  dreamedAt: string;
  isOwner: boolean;
  scene: DreamScene | null;
  model: string | null;
};

export async function toPublicDream(dream: DreamRow, ownerHash: string | null): Promise<PublicDream> {
  const scene = dream.status === "ready" ? await latestScene(dream.id) : null;
  return {
    id: dream.id,
    status: dream.status,
    error: dream.error,
    visibility: dream.visibility,
    language: dream.language,
    dreamedAt: dream.dreamedAt,
    isOwner: isOwner(dream, ownerHash),
    scene: scene?.scene ?? null,
    model: scene?.model ?? null,
  };
}
