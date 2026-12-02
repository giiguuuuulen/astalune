"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales } from "@/lib/i18n";

export function LangSwitch({ current }: { current: string }) {
  const pathname = usePathname();
  const rest = pathname.replace(/^\/(mn|en)(?=\/|$)/, "");

  return (
    <nav aria-label="Language" className="pointer-events-auto flex font-mono text-[11px] font-semibold uppercase">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          aria-current={l === current ? "page" : undefined}
          className={`px-2 py-1 ${l === current ? "bg-ink text-paper" : "text-ink hover:bg-ink/10"}`}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
