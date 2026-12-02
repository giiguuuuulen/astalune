/**
 * This device's list of dreams it has written, kept in localStorage. The
 * dreams themselves live on the server (`dreamId`); this list is what the
 * [F] archive shows until accounts exist.
 */
export type Mood = "wonder" | "joy" | "fear" | "longing" | "confusion" | "calm";
export type Visibility = "private" | "unlisted" | "public";

export type DreamDraft = {
  id: string;
  text: string;
  dreamedAt: string; // YYYY-MM-DD
  mood: Mood | null;
  visibility: Visibility;
  createdAt: string; // ISO
  /** Server id once submitted; the archive links to /d/{dreamId}. */
  dreamId?: string;
};

const KEY = "astralune:drafts";
const EVENT = "astralune:drafts-changed";

export function readDrafts(): DreamDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDraft(draft: Omit<DreamDraft, "id" | "createdAt">): DreamDraft {
  const full: DreamDraft = {
    ...draft,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  localStorage.setItem(KEY, JSON.stringify([full, ...readDrafts()]));
  window.dispatchEvent(new Event(EVENT));
  return full;
}

export function subscribeDrafts(callback: () => void): () => void {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
