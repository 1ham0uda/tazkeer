import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MyMessages } from "@/features/contact/MyMessages";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getDictionary(locale).contact.mine.title } : {};
}

/** Static shell; the messages are fetched in the browser from the account API. */
export default async function MyMessagesPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale).contact;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{t.mine.title}</h1>
        <p className="lead">{t.mine.lead}</p>
        <MyMessages locale={locale} t={t} />
      </div>
    </section>
  );
}
