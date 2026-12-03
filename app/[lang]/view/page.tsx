import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { STATIC_DEMO } from "@/lib/staticDemo";
import { LocalDreamViewer } from "@/components/site/LocalDreamViewer";
import { getDictionary } from "../dictionaries";

/** Viewer for the static demo build only; the server build uses /d/[id]. */
export default async function LocalViewPage({ params }: PageProps<"/[lang]/view">) {
  const { lang } = await params;
  if (!STATIC_DEMO || !hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <LocalDreamViewer dict={dict} lang={lang} />;
}
