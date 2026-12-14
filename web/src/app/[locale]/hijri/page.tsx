import type { Metadata } from "next";
import { seo } from "@/lib/seo";
import { notFound } from "next/navigation";
import { HijriAdjust } from "@/features/hijri/HijriAdjust";
import { HijriCalendar } from "@/features/hijri/HijriCalendar";
import { UpcomingEvents } from "@/features/hijri/UpcomingEvents";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = getDictionary(locale).seo.hijri;
  return seo(locale, "/hijri", s.title, s.desc);
}

export default async function HijriPage({ params }: { params: Params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const h = getDictionary(locale).hijri;
  return (
    <section className="section">
      <div className="container narrow">
        <h1>{h.page.title}</h1>
        <p className="lead">{h.page.lead}</p>
        <HijriCalendar h={h} locale={locale} />
        <UpcomingEvents h={h} locale={locale} />
        <aside className="callout">
          <p>{h.page.regional}</p>
          <HijriAdjust t={h.adjust} />
        </aside>
        <p className="fine-print">{h.note}</p>
      </div>
    </section>
  );
}
