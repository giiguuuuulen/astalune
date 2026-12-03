"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { readLocalScene } from "@/lib/staticDemo";
import { StickerTitle } from "@/components/hud/StickerTitle";
import { DreamReady } from "./DreamViewer";

const subscribeHash = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
const hashId = () => decodeURIComponent(window.location.hash.slice(1));

/** Static-demo viewer: the dream id is in the URL hash, the scene in localStorage. */
export function LocalDreamViewer({ dict, lang }: { dict: Dictionary; lang: string }) {
  const id = useSyncExternalStore(subscribeHash, hashId, () => null);
  const scene = useMemo(() => (id ? readLocalScene(id) : null), [id]);

  if (id === null) return <main className="min-h-dvh bg-paper" />;

  if (!scene) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_110%,var(--fog)_0%,var(--paper)_65%)] px-4">
        <div className="text-[clamp(2.4rem,7vw,5.5rem)]">
          <StickerTitle lines={dict.dream.failedLines} />
          <div className="mx-auto mt-8 flex max-w-md flex-col items-center gap-5 text-center font-mono text-sm">
            <p className="bg-paper/85 px-4 py-3 shadow-[4px_4px_0_var(--ink)]">{dict.dream.missingLocal}</p>
            <Link
              href={`/${lang}/write`}
              className="bg-moon px-5 py-3 font-semibold uppercase tracking-[0.1em] text-ink shadow-[4px_4px_0_var(--ink)]"
            >
              {dict.dream.newDream} →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <DreamReady
      key={id}
      dict={dict}
      lang={lang}
      dream={{
        id,
        status: "ready",
        error: null,
        visibility: "private",
        language: scene.language,
        dreamedAt: "",
        isOwner: true,
        scene,
        model: "local-keywords",
      }}
    />
  );
}
