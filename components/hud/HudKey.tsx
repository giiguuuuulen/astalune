"use client";

import { useEffect } from "react";

type Props = {
  keyName: string;
  label: string;
  onPress: () => void;
  className?: string;
};

/** Dark HUD button with a keyboard shortcut, e.g. [F] Dream archive. */
export function HudKey({ keyName, label, onPress, className = "" }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ignore typing in fields; the target can also be document/window, which has no closest().
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === keyName.toLowerCase()) onPress();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyName, onPress]);

  return (
    <button
      type="button"
      onClick={onPress}
      aria-keyshortcuts={keyName.toUpperCase()}
      className={`pointer-events-auto flex items-center gap-3 bg-ink px-3 py-2 font-mono text-[13px] font-semibold uppercase tracking-[0.08em] text-paper transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${className}`}
    >
      <span className="hud-key">{keyName.toUpperCase()}</span>
      {label}
    </button>
  );
}
