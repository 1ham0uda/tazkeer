import type { Metadata } from "next";
import { seo, fillSeo } from "@/lib/seo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { AdhkarList } from "@/features/adhkar/AdhkarList";
import { AdhkarSource } from "@/features/adhkar/AdhkarSource";
import { AFTER_PRAYER, DAILY_CHAPTER_REFS, MORNING_EVENING, SESSIONS, adhkarAvailable, loadAdhkarManifest, loadCategories, loadCategory, type SessionSlug } from "@/features/adhkar/content";
import { countLabel } from "@/features/adhkar/labels";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

type Params = Promise<{ locale: string; id: string }>;

export const dynamicParams = false;

/** Chapter pages by number; the morning and evening chapter has a page per session instead. */
export function generateStaticParams() {
  if (!adhkarAvailable()) return [];
  const ids = [...loadCategories().map((c) => String(c.id)), ...SESSIONS];
  return locales.flatMap((locale) => ids.map((id) => ({ locale, id })));
}

function find(id: string): { category: ReturnType<typeof loadCategory>; session?: SessionSlug } {
  if ((SESSIONS as readonly string[]).includes(id)) return { category: loadCategory(MORNING_EVENING), session: id as SessionSlug };
  const n = Number(id);
  return { category: Number.isInteger(n) && String(n) === id ? loadCategory(n) : undefined };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) return {};
  const { category, session } = find(id);
  if (!category) return {};
  const t = getDictionary(locale);
  const v = { name: session ? t.adhkar.sessionTitle[session] : locale === "ar" ? category.ar : category.en };
  return seo(locale, `/adhkar/${id}`, fillSeo(t.seo.adhkarChapter.title, v), fillSeo(t.seo.adhkarChapter.desc, v));
}

export default async function AdhkarChapterPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !adhkarAvailable()) notFound();
  // The combined chapter now has a page per session; keep old links working.
  if (id === String(MORNING_EVENING)) redirect(`/${locale}/adhkar/morning`);
  const { category: c, session } = find(id);
  if (!c) notFound();
  const t = getDictionary(locale);
  const nf = new Intl.NumberFormat(locale);
  const other = session === "morning" ? "evening" : "morning";

  return (
    <section className="section">
      <div className="container reader">
        <header className="chapter-header">
          <p className="muted">
            <Link href={`/${locale}/adhkar`}>
              <Icon name="arrow-start" size={16} /> {t.adhkar.back}
            </Link>
          </p>
          {session ? (
            <>
              <span className={`session-badge is-${session}`} aria-hidden="true">
                <Icon name={session === "morning" ? "sun" : "moon"} size={26} />
              </span>
              <h1>{t.adhkar.sessionTitle[session]}</h1>
              <p className="chapter-en">{t.adhkar.fromChapter.replace("{chapter}", locale === "ar" ? c.ar : c.en)}</p>
            </>
          ) : (
            <>
              <h1 lang="ar" dir="rtl">
                {c.ar}
              </h1>
              {locale === "en" && <p className="chapter-en">{c.en}</p>}
            </>
          )}
          <p className="muted">{countLabel(t.adhkar, c.items.length, nf)}</p>
        </header>
        <AdhkarList
          category={c.id}
          items={c.items}
          session={session}
          track={session ?? DAILY_CHAPTER_REFS[c.id]}
          prayerPicker={c.id === AFTER_PRAYER ? { label: t.adhkar.prayerPicker, names: t.prayer.names } : undefined}
          locale={locale}
          t={t.adhkar}
          trackNames={t.tracker.adhkar}
        />
        {session && (
          <p className="adhkar-links">
            <Link href={`/${locale}/adhkar/${other}`}>
              <Icon name={other === "morning" ? "sun" : "moon"} size={16} /> {t.adhkar.sessionTitle[other]}
            </Link>
          </p>
        )}
        <AdhkarSource t={t.adhkar} manifest={loadAdhkarManifest()} locale={locale} />
      </div>
    </section>
  );
}
