import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { hasLocale } from "@/lib/i18n";
import { canView, getDream, toPublicDream } from "@/lib/dreams";
import { currentOwnerHash } from "@/lib/owner";
import { DreamViewer } from "@/components/site/DreamViewer";
import { getDictionary } from "../../dictionaries";

export default function DreamPage({ params }: PageProps<"/[lang]/d/[id]">) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-paper" />}>
      <DreamLoader params={params} />
    </Suspense>
  );
}

async function DreamLoader({ params }: { params: PageProps<"/[lang]/d/[id]">["params"] }) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  // Database reads must happen per request, never during prerendering.
  await connection();
  const [dict, dream, ownerHash] = await Promise.all([getDictionary(lang), getDream(id), currentOwnerHash()]);
  if (!dream || !canView(dream, ownerHash)) notFound();
  return <DreamViewer dict={dict} lang={lang} initial={await toPublicDream(dream, ownerHash)} />;
}
