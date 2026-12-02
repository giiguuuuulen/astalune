import { notFound } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { WriteForm } from "@/components/site/WriteForm";
import { getDictionary } from "../dictionaries";

export default async function WritePage({ params }: PageProps<"/[lang]/write">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return <WriteForm dict={dict} lang={lang} />;
}
