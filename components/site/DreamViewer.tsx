"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { PublicDream } from "@/lib/dreams";
import { captionLines } from "@/lib/scene/schema";
import { STATIC_DEMO } from "@/lib/staticDemo";
import { useDream } from "@/lib/store";
import { ArchiveDrawer } from "@/components/hud/ArchiveDrawer";
import { Coordinates } from "@/components/hud/Coordinates";
import { DreamMeter } from "@/components/hud/DreamMeter";
import { HudKey } from "@/components/hud/HudKey";
import { LangSwitch } from "@/components/hud/LangSwitch";
import { MoonMark } from "@/components/hud/MoonMark";
import { StickerTitle } from "@/components/hud/StickerTitle";
import { ScrollDriver } from "./ScrollDriver";

const DreamWorld = dynamic(() => import("@/components/three/dream/DreamWorld"), { ssr: false });

type Props = { dict: Dictionary; lang: string; initial: PublicDream };
type ErrorCode = keyof Dictionary["dream"]["errors"];

export function DreamViewer({ dict, lang, initial }: Props) {
  const [dream, setDream] = useState(initial);
  const [timedOut, setTimedOut] = useState(false);
  const pending = dream.status === "queued" || dream.status === "processing";

  // Follow the pipeline over SSE, then load the finished scene.
  useEffect(() => {
    if (!pending) return;
    const events = new EventSource(`/api/dreams/${dream.id}/events`);
    events.addEventListener("status", async (e) => {
      const data = JSON.parse((e as MessageEvent).data) as { status: PublicDream["status"]; error: string | null };
      if (data.status === "ready") {
        events.close();
        const res = await fetch(`/api/dreams/${dream.id}`, { cache: "no-store" });
        if (res.ok) setDream(await res.json());
        return;
      }
      if (data.status === "failed") events.close();
      setDream((d) => ({ ...d, status: data.status, error: data.error }));
    });
    events.addEventListener("timeout", () => {
      events.close();
      setTimedOut(true);
    });
    return () => events.close();
  }, [pending, dream.id]);

  const retry = useCallback(async () => {
    const res = await fetch(`/api/dreams/${dream.id}/retry`, { method: "POST" });
    if (res.ok) setDream((d) => ({ ...d, status: "queued", error: null }));
  }, [dream.id]);

  if (dream.status === "ready" && dream.scene) {
    return <DreamReady dict={dict} lang={lang} dream={dream as PublicDream & { scene: NonNullable<PublicDream["scene"]> }} />;
  }

  const failed = dream.status === "failed";
  const errorCode = (timedOut ? "timeout" : dream.error ?? "internal") as ErrorCode;

  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_50%_110%,var(--fog)_0%,var(--paper)_65%)] px-4">
      <Header dict={dict} lang={lang} />
      <div className="text-[clamp(2.4rem,7vw,5.5rem)]">
        <StickerTitle key={failed ? "failed" : "forming"} lines={failed ? dict.dream.failedLines : dict.dream.forming} />
        <div className="mx-auto mt-8 max-w-md text-center font-mono text-sm" role="status" aria-live="polite">
          {failed || timedOut ? (
            <>
              <p className="bg-paper/85 px-4 py-3 shadow-[4px_4px_0_var(--ink)]">{dict.dream.errors[errorCode] ?? dict.dream.errors.internal}</p>
              {failed && dream.isOwner && (
                <button
                  type="button"
                  onClick={retry}
                  className="mt-5 bg-moon px-5 py-3 font-semibold uppercase tracking-[0.1em] text-ink shadow-[4px_4px_0_var(--ink)]"
                >
                  {dict.dream.retry}
                </button>
              )}
            </>
          ) : (
            <ol className="space-y-2 text-left">
              {(["queued", "processing"] as const).map((step) => {
                const done = step === "queued" ? dream.status === "processing" : false;
                const active = dream.status === step;
                return (
                  <li key={step} className={`flex items-center gap-3 ${active || done ? "opacity-100" : "opacity-40"}`}>
                    <span className={`grid size-5 place-items-center border-2 border-ink ${done ? "bg-ink text-paper" : ""}`}>
                      {done ? "✓" : active ? <MoonMark className="h-3 w-3 animate-pulse" /> : null}
                    </span>
                    {dict.dream.steps[step]}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
      <ArchiveDrawer labels={dict.archive} locale={lang} />
    </main>
  );
}

function Header({ dict, lang, extra }: { dict: Dictionary; lang: string; extra?: React.ReactNode }) {
  const router = useRouter();
  const setArchiveOpen = useDream((s) => s.setArchiveOpen);
  const openArchive = useCallback(() => setArchiveOpen(!useDream.getState().archiveOpen), [setArchiveOpen]);
  const goWrite = useCallback(() => router.push(`/${lang}/write`), [router, lang]);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between p-5 sm:p-7">
      <HudKey keyName="f" label={dict.hud.storage} onPress={openArchive} />
      <div className="flex flex-col items-end gap-3">
        <HudKey keyName="g" label={dict.dream.newDream} onPress={goWrite} />
        <div className="flex items-center gap-2">
          {extra}
          <LangSwitch current={lang} />
        </div>
      </div>
    </header>
  );
}

function ShareButton({ dict, dream }: { dict: Dictionary; dream: PublicDream }) {
  const [copied, setCopied] = useState(false);
  if (dream.visibility === "private") {
    return <span className="bg-paper/80 px-2 py-1 font-mono text-[11px] uppercase tracking-wider">{dict.dream.privateNote}</span>;
  }
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="pointer-events-auto bg-moon px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink"
    >
      {copied ? dict.dream.copied : dict.dream.share}
    </button>
  );
}

export function DreamReady({ dict, lang, dream }: { dict: Dictionary; lang: string; dream: PublicDream & { scene: NonNullable<PublicDream["scene"]> } }) {
  const { scene } = dream;
  const section = useDream((s) => s.section);
  const router = useRouter();
  const beats = scene.beats;
  const beat = beats[Math.min(section, beats.length - 1)];
  const isLast = section >= beats.length - 1;
  // Long captions (e.g. from the local parser) get a smaller sticker size.
  const size =
    beat.caption.length > 44
      ? "text-[clamp(1.5rem,3.6vw,3rem)]"
      : beat.caption.length > 24
        ? "text-[clamp(1.8rem,4.6vw,4rem)]"
        : "text-[clamp(2rem,5.6vw,4.8rem)]";

  return (
    <>
      <ScrollDriver sections={beats.length} />
      <DreamWorld scene={scene} />
      <Header dict={dict} lang={lang} extra={<ShareButton dict={dict} dream={dream} />} />

      <div className={`pointer-events-none fixed inset-x-0 top-[13vh] z-30 px-4 ${size}`}>
        <StickerTitle
          key={section}
          as={section === 0 ? "h1" : "h2"}
          lines={captionLines(beat.caption)}
          badge={section === 0 ? scene.title : undefined}
          tapeLabel={section === 0 ? dict.hud.scroll : undefined}
        />
        {isLast && (
          <div className="mt-8 flex flex-col items-center gap-4 font-mono text-sm">
            <p className="bg-paper/85 px-4 py-2 shadow-[4px_4px_0_var(--ink)]">{dict.dream.end}</p>
            <button
              type="button"
              onClick={() => router.push(`/${lang}/write`)}
              className="pointer-events-auto bg-moon px-5 py-3 font-semibold uppercase tracking-[0.1em] text-ink shadow-[4px_4px_0_var(--ink)] transition-transform hover:-translate-y-0.5"
            >
              {dict.dream.newDream} →
            </button>
          </div>
        )}
      </div>

      <div className="pointer-events-none fixed bottom-6 left-5 z-30 font-mono text-[11px] font-semibold uppercase tracking-widest">
        {dict.dream.beat} {Math.min(section, beats.length - 1) + 1} / {beats.length}
      </div>
      {dream.model === "local-keywords" && (
        <p className="pointer-events-none fixed inset-x-0 bottom-28 z-30 mx-auto w-fit max-w-[80vw] bg-paper/80 px-3 py-1 text-center font-mono text-[11px] sm:bottom-6">
          {STATIC_DEMO ? dict.dream.demoNote : dict.dream.localParser}
        </p>
      )}

      {/* Readable version of the whole dream for screen readers. */}
      <ol className="sr-only">
        {beats.map((b, i) => (
          <li key={i}>{b.caption}</li>
        ))}
      </ol>

      <Coordinates />
      <DreamMeter labels={dict.hud} />
      <ArchiveDrawer labels={dict.archive} locale={lang} />
      <div style={{ height: `${beats.length * 100}vh` }} aria-hidden />
    </>
  );
}
