import { buildGuide } from "@tazkeer/core/guide/guide";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

/** The guide's text for the cards and tips, fetched only when one is about to show. */
export const dynamic = "force-static";
export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export async function GET(_: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ guide: buildGuide("web", getDictionary(locale), locale) });
}
