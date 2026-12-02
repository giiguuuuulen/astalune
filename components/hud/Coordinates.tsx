"use client";

import { useEffect, useRef } from "react";
import { pointer } from "@/lib/store";

/** X / Y readouts on the left and right edges, following the pointer. */
export function Coordinates() {
  const xRef = useRef<HTMLSpanElement>(null);
  const yRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.px = e.clientX;
      pointer.py = e.clientY;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      if (xRef.current) xRef.current.textContent = String(Math.round(e.clientX));
      if (yRef.current) yRef.current.textContent = String(Math.round(e.clientY));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-x-3 top-1/2 z-40 flex justify-between font-mono text-[11px] font-semibold tabular-nums text-ink"
      aria-hidden
    >
      <span>
        X <span ref={xRef}>0</span>
      </span>
      <span>
        <span ref={yRef}>0</span> Y
      </span>
    </div>
  );
}
