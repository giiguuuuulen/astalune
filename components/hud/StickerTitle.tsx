"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { MoonMark } from "./MoonMark";

type Props = {
  lines: string[];
  badge?: string;
  /** Short label printed on a strip of tape across the title. */
  tapeLabel?: string;
  className?: string;
  as?: "h1" | "h2";
};

// Fixed, slightly-off rotations so each line looks hand-placed.
const TILTS = [-1.6, 0.9, -0.6, 1.3];

export function StickerTitle({ lines, badge, tapeLabel, className = "", as: Heading = "h1" }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-sticker]",
        { y: reduce ? 0 : 28, opacity: 0, rotate: (i: number) => TILTS[i % TILTS.length] * 4 },
        {
          y: 0,
          opacity: 1,
          rotate: (i: number) => TILTS[i % TILTS.length],
          duration: reduce ? 0.2 : 0.7,
          ease: "back.out(1.8)",
          stagger: 0.08,
        },
      );
    }, el);
    return () => ctx.revert();
  }, [lines]);

  return (
    <div ref={root} className={`relative mx-auto w-fit text-center ${className}`}>
      {badge && (
        <div
          data-sticker
          className="mx-auto mb-[0.04em] flex w-fit flex-col items-center bg-ink px-3 pb-1 pt-2 text-paper"
        >
          <MoonMark className="h-5 w-7" />
          <span className="mt-0.5 font-mono text-[10px] tracking-[0.2em]">{badge}</span>
        </div>
      )}
      <Heading className="relative">
        {lines.map((line, i) => (
          <span key={`${line}-${i}`} data-sticker className="sticker-line">
            {line}
          </span>
        ))}
      </Heading>
      <span className="tape left-[-4%] top-[38%] w-[34%] -rotate-3" aria-hidden />
      <span className="tape bottom-[10%] right-[6%] w-[42%] rotate-2" aria-hidden />
      {tapeLabel && (
        <span className="absolute left-1/2 top-[44%] -translate-x-1/2 -rotate-2 whitespace-nowrap bg-ink px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-paper">
          {tapeLabel}
        </span>
      )}
    </div>
  );
}
