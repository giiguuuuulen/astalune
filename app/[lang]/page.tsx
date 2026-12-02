import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { Landing } from "@/components/site/Landing";
import { getDictionary } from "./dictionaries";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <Landing dict={dict} lang={lang} />;
}
