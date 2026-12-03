/**
 * Static demo build (GitHub Pages). There is no server there, so dreams are
 * interpreted in the browser by the local keyword parser and the scene is kept
 * in this device's localStorage. Enabled with NEXT_PUBLIC_STATIC_DEMO=1 at
 * build time; the normal server build never takes these paths.
 */
import type { DreamScene } from "@/lib/scene/schema";

export const STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

const sceneKey = (id: string) => `astralune:scene:${id}`;

/** Where a saved dream is viewed: the server page, or the demo's local viewer. */
export function dreamHref(lang: string, id: string) {
  return STATIC_DEMO ? `/${lang}/view#${id}` : `/${lang}/d/${id}`;
}

export function saveLocalScene(id: string, scene: DreamScene) {
  localStorage.setItem(sceneKey(id), JSON.stringify(scene));
}

export function readLocalScene(id: string): DreamScene | null {
  try {
    const raw = localStorage.getItem(sceneKey(id));
    return raw ? (JSON.parse(raw) as DreamScene) : null;
  } catch {
    return null;
  }
}
