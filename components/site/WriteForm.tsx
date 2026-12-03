"use client";

import { useCallback, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { saveDraft, type Mood, type Visibility } from "@/lib/drafts";
import { MAX_DREAM_CHARS, MIN_DREAM_CHARS } from "@/lib/limits";
import { STATIC_DEMO, dreamHref, saveLocalScene } from "@/lib/staticDemo";
import { useDream } from "@/lib/store";
import { ArchiveDrawer } from "@/components/hud/ArchiveDrawer";
import { HudKey } from "@/components/hud/HudKey";
import { LangSwitch } from "@/components/hud/LangSwitch";
import { StickerTitle } from "@/components/hud/StickerTitle";

const MOODS: Mood[] = ["wonder", "joy", "fear", "longing", "confusion", "calm"];
const VISIBILITY: Visibility[] = ["private", "unlisted", "public"];

/** Local calendar date (YYYY-MM-DD), read only in the browser. */
function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const noSubscribe = () => () => {};

type Props = { dict: Dictionary; lang: string };

export function WriteForm({ dict, lang }: Props) {
  const t = dict.write;
  const router = useRouter();
  const setArchiveOpen = useDream((s) => s.setArchiveOpen);
  const [text, setText] = useState("");
  const today = useSyncExternalStore(noSubscribe, localToday, () => "");
  const [pickedDate, setDreamedAt] = useState<string | null>(null);
  const dreamedAt = pickedDate ?? today;
  const [mood, setMood] = useState<Mood | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("private");
  const [status, setStatus] = useState<"idle" | "short" | "sending" | "error" | "limited">("idle");

  const openArchive = useCallback(() => setArchiveOpen(!useDream.getState().archiveOpen), [setArchiveOpen]);
  const goHome = useCallback(() => router.push(`/${lang}`), [router, lang]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const body = { text: text.trim(), dreamedAt: dreamedAt || localToday(), mood, visibility };
    if (body.text.length < MIN_DREAM_CHARS) {
      setStatus("short");
      return;
    }
    setStatus("sending");
    if (STATIC_DEMO) {
      // No server on the static demo: interpret in the browser and keep the scene on this device.
      const { parseDreamLocally } = await import("@/lib/scene/localParser");
      const id = crypto.randomUUID();
      saveLocalScene(id, parseDreamLocally(body.text, mood));
      saveDraft({ ...body, visibility: "private", dreamId: id });
      router.push(dreamHref(lang, id));
      return;
    }
    try {
      const res = await fetch("/api/dreams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 429) return setStatus("limited");
      if (!res.ok) return setStatus("error");
      const { id } = (await res.json()) as { id: string };
      saveDraft({ ...body, dreamId: id });
      router.push(dreamHref(lang, id));
    } catch {
      setStatus("error");
    }
  }

  const chip = (active: boolean) =>
    `cursor-pointer border-2 border-ink px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
      active ? "bg-ink text-paper" : "bg-paper hover:bg-ink/10"
    }`;

  return (
    <main className="min-h-dvh bg-[radial-gradient(ellipse_at_50%_120%,var(--fog)_0%,var(--paper)_60%)] px-4 pb-24">
      <header className="flex items-start justify-between py-5 sm:px-3 sm:py-7">
        <HudKey keyName="f" label={dict.hud.storage} onPress={openArchive} />
        <div className="flex flex-col items-end gap-3">
          <HudKey keyName="h" label={t.back} onPress={goHome} />
          <LangSwitch current={lang} />
        </div>
      </header>

      <StickerTitle lines={t.lines} className="mt-4 text-[clamp(2.4rem,7vw,5.5rem)]" />

      <form onSubmit={onSubmit} className="mx-auto mt-12 max-w-2xl space-y-7">
        <div className="relative border-2 border-ink bg-paper shadow-[6px_6px_0_var(--ink)]">
          <label htmlFor="dream" className="sr-only">
            {t.lines.join(" ")}
          </label>
          <textarea
            id="dream"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (status !== "idle") setStatus("idle");
            }}
            placeholder={t.placeholder}
            rows={9}
            maxLength={MAX_DREAM_CHARS}
            className="block w-full resize-y bg-transparent p-5 font-mono text-[15px] leading-relaxed text-ink placeholder:text-ink-soft/60 focus:outline-none"
          />
          <span className="absolute bottom-2 right-3 font-mono text-[11px] text-ink-soft">
            {text.length} {t.chars}
          </span>
        </div>

        <div className="grid gap-7 sm:grid-cols-[auto_1fr]">
          <label className="flex flex-col gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest">{t.date}</span>
            <input
              type="date"
              value={dreamedAt}
              max={today || undefined}
              onChange={(e) => setDreamedAt(e.target.value)}
              className="border-2 border-ink bg-paper px-3 py-1.5 font-mono text-sm"
            />
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest">{t.mood}</legend>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mood === m}
                  onClick={() => setMood(mood === m ? null : m)}
                  className={chip(mood === m)}
                >
                  {t.moods[m]}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <fieldset>
          <legend className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest">{t.visibility}</legend>
          <div className="flex flex-wrap gap-2">
            {VISIBILITY.map((v) => (
              <label key={v} className={chip(visibility === v)}>
                <input
                  type="radio"
                  name="visibility"
                  value={v}
                  checked={visibility === v}
                  onChange={() => setVisibility(v)}
                  className="sr-only"
                />
                {t[v]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="submit"
            disabled={status === "sending"}
            className="bg-ink px-7 py-3 disabled:cursor-wait disabled:opacity-60 font-display text-xl font-bold uppercase tracking-wide text-paper shadow-[4px_4px_0_var(--moon)] transition-transform hover:-translate-y-0.5"
          >
            {status === "sending" ? t.sending : t.submit}
          </button>
          <p role="status" className="font-mono text-sm">
            {status === "short" && <span className="bg-moon px-2 py-1">{t.tooShort}</span>}
            {status === "error" && <span className="bg-moon px-2 py-1">{t.sendError}</span>}
            {status === "limited" && <span className="bg-moon px-2 py-1">{t.rateLimited}</span>}
          </p>
        </div>
      </form>

      <p className="mt-16 text-center">
        <Link href={`/${lang}`} className="font-mono text-xs uppercase tracking-widest underline-offset-4 hover:underline">
          ← Astralune
        </Link>
      </p>

      <ArchiveDrawer labels={dict.archive} locale={lang} />
    </main>
  );
}
