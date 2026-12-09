import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StopReminders } from "@/features/reminders/StopReminders";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).account.reminderStopTitle, robots: { index: false } } : {};
}

export default async function Page({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).account;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.reminderStopTitle}</h1>
        <p className="lead">{t.reminderStopLead}</p>
        <StopReminders locale={locale} t={t} />
      </div>
    </section>
  );
}
