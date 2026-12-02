"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useDream } from "@/lib/store";

/** Smooth scrolling that feeds normalised progress (0..1) into the store. */
export function ScrollDriver({ sections }: { sections: number }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({ autoRaf: true, lerp: reduce ? 1 : 0.08 });
    const update = () => useDream.getState().setProgress(lenis.progress || 0, sections);
    lenis.on("scroll", update);
    update();
    return () => lenis.destroy();
  }, [sections]);

  return null;
}
