"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useDream } from "@/lib/store";
import { readDrafts, subscribeDrafts, type DreamDraft } from "@/lib/drafts";
import { dreamHref } from "@/lib/staticDemo";

type Props = {
  labels: { title: string; empty: string; close: string; draft: string };
  locale: string;
};

const EMPTY: DreamDraft[] = [];
let cache: { raw: string | null; list: DreamDraft[] } = { raw: null, list: EMPTY };

// useSyncExternalStore needs a stable snapshot, so cache by the raw string.
function snapshot(): DreamDraft[] {
  const raw = localStorage.getItem("astralune:drafts");
  if (raw !== cache.raw) cache = { raw, list: readDrafts() };
  return cache.list;
}

/** Slide-in "[F]" panel listing the dreams saved on this device. */
export function ArchiveDrawer({ labels, locale }: Props) {
  const open = useDream((s) => s.archiveOpen);
  const setOpen = useDream((s) => s.setArchiveOpen);
  const drafts = useSyncExternalStore(subscribeDrafts, snapshot, () => EMPTY);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const fmt = new Intl.DateTimeFormat(locale === "mn" ? "mn-MN" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-50 bg-ink/30 transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={labels.title}
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-full max-w-md flex-col bg-paper-deep transition-[translate,box-shadow] duration-500 ease-out ${open ? "translate-x-0 shadow-[8px_0_0_rgba(52,50,45,0.25)]" : "-translate-x-full"}`}
      >
        <header className="flex items-center justify-between bg-ink px-5 py-4 text-paper">
          <h2 className="font-display text-2xl font-bold uppercase">{labels.title}</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="font-mono text-xs font-semibold uppercase tracking-widest underline-offset-4 hover:underline"
          >
            {labels.close} <span className="hud-key ml-1">ESC</span>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5" data-lenis-prevent>
          {drafts.length === 0 ? (
            <p className="mt-10 text-center font-mono text-sm leading-relaxed text-ink-soft">{labels.empty}</p>
          ) : (
            <ul className="space-y-4">
              {drafts.map((d) => (
                <li key={d.id}>
                  <Link
                    href={d.dreamId ? dreamHref(locale, d.dreamId) : `/${locale}/write`}
                    onClick={() => setOpen(false)}
                    className="block border-2 border-ink bg-paper p-4 shadow-[4px_4px_0_var(--ink)] transition-transform hover:-translate-y-0.5"
                  >
                    <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-semibold uppercase tracking-wider">
                      <span>{fmt.format(new Date(d.dreamedAt))}</span>
                      {d.dreamId ? <span aria-hidden>→</span> : <span className="bg-moon px-1.5 py-0.5">{labels.draft}</span>}
                    </div>
                    <p className="line-clamp-4 text-sm leading-relaxed">{d.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
