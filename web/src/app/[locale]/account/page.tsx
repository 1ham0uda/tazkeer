import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountDashboard } from "@/features/account/AccountDashboard";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).account.title } : {};
}

/** Static shell; the signed-in data is fetched in the browser from the account API. */
export default async function AccountPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  const names = quranAvailable() ? loadSurahList().map((s) => (locale === "ar" ? s.ar : s.tr)) : [];
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.title}</h1>
        <AccountDashboard locale={locale} t={t} surahNames={names} />
      </div>
    </section>
  );
}
