"use client";

import { useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { useDream } from "@/lib/store";
import { ArchiveDrawer } from "@/components/hud/ArchiveDrawer";
import { Coordinates } from "@/components/hud/Coordinates";
import { DreamMeter } from "@/components/hud/DreamMeter";
import { HudKey } from "@/components/hud/HudKey";
import { LangSwitch } from "@/components/hud/LangSwitch";
import { StickerTitle } from "@/components/hud/StickerTitle";
import { ScrollDriver } from "./ScrollDriver";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

type Props = { dict: Dictionary; lang: string };

export function Landing({ dict, lang }: Props) {
  const router = useRouter();
  const section = useDream((s) => s.section);
  const setArchiveOpen = useDream((s) => s.setArchiveOpen);
  const sectionCount = dict.sections.length + 1;
  const isLast = section === sectionCount - 1;

  const openArchive = useCallback(() => setArchiveOpen(!useDream.getState().archiveOpen), [setArchiveOpen]);
  const goWrite = useCallback(() => router.push(`/${lang}/write`), [router, lang]);

  const active = section === 0 ? null : dict.sections[section - 1];

  return (
    <>
      <ScrollDriver sections={sectionCount} />
      <HeroScene />

      {/* Fixed HUD + titles; the tall spacer below only provides scroll distance. */}
      <div className="pointer-events-none fixed inset-0 z-30">
        <header className="flex items-start justify-between p-5 sm:p-7">
          <HudKey keyName="f" label={dict.hud.storage} onPress={openArchive} />
          <div className="flex flex-col items-end gap-3">
            <HudKey keyName="g" label={dict.hud.write} onPress={goWrite} />
            <LangSwitch current={lang} />
          </div>
        </header>

        <div className="absolute inset-x-0 top-[12vh] px-4 text-[clamp(2.6rem,7.4vw,6.6rem)]">
          {section === 0 ? (
            <StickerTitle key="hero" lines={dict.hero.lines} badge={dict.hero.badge} tapeLabel={dict.hud.scroll} />
          ) : (
            active && (
              <div key={section}>
                <StickerTitle lines={active.lines} as="h2" />
                <p className="mx-auto mt-6 max-w-md bg-paper/85 px-4 py-3 text-center font-mono text-sm leading-relaxed text-ink shadow-[4px_4px_0_var(--ink)] sm:text-[15px]">
                  {active.body}
                </p>
                {isLast && (
                  <div className="mt-6 flex justify-center">
                    <button
                      type="button"
                      onClick={goWrite}
                      className="pointer-events-auto bg-moon px-5 py-3 font-mono text-sm font-semibold uppercase tracking-[0.1em] text-ink shadow-[4px_4px_0_var(--ink)] transition-transform hover:-translate-y-0.5"
                    >
                      {dict.cta} →
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>

        {/* Off-screen copy of every section for screen readers and crawlers. */}
        <div className="sr-only">
          {dict.sections.map((s) => (
            <section key={s.lines.join(" ")}>
              <h2>{s.lines.join(" ")}</h2>
              <p>{s.body}</p>
            </section>
          ))}
        </div>
      </div>

      <Coordinates />
      <DreamMeter labels={dict.hud} />
      <ArchiveDrawer labels={dict.archive} locale={lang} />

      <div style={{ height: `${sectionCount * 100}vh` }} aria-hidden />
    </>
  );
}
