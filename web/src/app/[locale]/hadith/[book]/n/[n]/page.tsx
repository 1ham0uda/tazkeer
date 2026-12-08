import { notFound, redirect } from "next/navigation";
import { hadithAvailable, loadBook, locate, parsePositive } from "@/features/hadith/content";
import { isLocale } from "@/i18n/config";

type Params = Promise<{ locale: string; book: string; n: string }>;

export const dynamic = "force-dynamic";

/** /hadith/<book>/n/<number> → the chapter page that holds it, scrolled to the hadith. */
export default async function HadithByNumber({ params }: { params: Params }) {
  const { locale, book, n } = await params;
  const b = isLocale(locale) && hadithAvailable() ? loadBook(book) : undefined;
  const num = parsePositive(n);
  const at = b && num ? locate(b, num) : null;
  if (!b || !num || !at) notFound();
  redirect(`/${locale}/hadith/${b.slug}/${at.chapter}${at.part > 1 ? `/${at.part}` : ""}#h${num}`);
}
