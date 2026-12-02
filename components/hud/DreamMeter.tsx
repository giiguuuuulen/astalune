"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useDream } from "@/lib/store";
import { setAmbient } from "@/lib/ambient";
import { readDrafts, subscribeDrafts } from "@/lib/drafts";
import { MoonMark } from "./MoonMark";

const SEGMENTS = 12;

type Props = {
  labels: { soundOn: string; soundOff: string; dreams: string };
};

/** Bottom-right cluster: saved-dream count, scroll progress segments, sound vinyl. */
export function DreamMeter({ labels }: Props) {
  const soundOn = useDream((s) => s.soundOn);
  const toggleSound = useDream((s) => s.toggleSound);
  const segmentsRef = useRef<HTMLDivElement>(null);

  const count = useSyncExternalStore(
    subscribeDrafts,
    () => readDrafts().length,
    () => 0,
  );

  // Fill segments straight from the store, without re-rendering React.
  useEffect(() => {
    const paint = (progress: number) => {
      const filled = Math.round(progress * SEGMENTS);
      segmentsRef.current?.querySelectorAll("span").forEach((seg, i) => {
        seg.style.opacity = i < filled ? "1" : "0.25";
      });
    };
    paint(useDream.getState().progress);
    return useDream.subscribe((s) => paint(s.progress));
  }, []);

  useEffect(() => {
    void setAmbient(soundOn);
  }, [soundOn]);

  return (
    <div className="pointer-events-auto fixed bottom-5 right-5 z-40 flex items-end gap-5 text-ink">
      <div className="mb-3 flex items-center gap-4">
        <span className="flex items-center gap-1.5 font-mono text-base font-semibold" title={labels.dreams}>
          <MoonMark className="h-4 w-5" />
          <span className="sr-only">{labels.dreams}:</span>
          {count}
        </span>
        <div ref={segmentsRef} className="hidden gap-[3px] sm:flex" aria-hidden>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span key={i} className="h-2.5 w-4 bg-ink opacity-25 transition-opacity duration-300" />
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? labels.soundOff : labels.soundOn}
        className="grid size-24 place-items-center rounded-full border-[6px] border-ink/25 focus-visible:outline-2 focus-visible:outline-ink"
      >
        <span
          className="grid size-16 place-items-center rounded-full bg-ink"
          style={{
            animation: "vinyl 4s linear infinite",
            animationPlayState: soundOn ? "running" : "paused",
            backgroundImage:
              "repeating-radial-gradient(circle, transparent 0 3px, rgba(217,208,180,0.18) 3px 4px)",
          }}
        >
          <span className="size-4 rounded-full bg-moon" />
        </span>
      </button>
    </div>
  );
}
