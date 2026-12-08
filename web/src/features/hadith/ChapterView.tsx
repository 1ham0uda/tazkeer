import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { PART_SIZE, loadChapter, loadHadithManifest, partCount, type BookInfo, type ChapterInfo } from "./content";
import { HadithActions } from "./HadithActions";
import { HadithSource } from "./HadithSource";

/** One page (up to PART_SIZE hadiths) of a chapter. The text is shown exactly as exported. */
export function ChapterView({ locale, book, chapter, part }: { locale: Locale; book: BookInfo; chapter: ChapterInfo; part: number }) {
  const t = getDictionary(locale).hadith;
  const nf = new Intl.NumberFormat(locale);
  const parts = partCount(chapter.count);
  const hadiths = loadChapter(book.slug, chapter.i).slice((part - 1) * PART_SIZE, part * PART_SIZE);
  const idx = book.chapters.findIndex((c) => c.i === chapter.i);
  const prevChapter = book.chapters[idx - 1];
  const nextChapter = book.chapters[idx + 1];
  const href = (c: number, p = 1) => `/${locale}/hadith/${book.slug}/${c}${p > 1 ? `/${p}` : ""}`;
  const bookTitle = locale === "ar" ? book.ar : book.en;
  const sep = locale === "ar" ? "، " : ", ";
  const actionLabels = { read: t.read, copy: t.copy, copied: t.copied, link: t.link };

  const pager = parts > 1 && (
    <nav className="part-nav" aria-label={t.part.replace("{n}", nf.format(part)).replace("{total}", nf.format(parts))}>
      {part > 1 ? (
        <Link className="button button-quiet" href={href(chapter.i, part - 1)}>
          <Icon name="arrow-start" size={16} />
          {t.prevPart}
        </Link>
      ) : (
        <span />
      )}
      <span className="muted">{t.part.replace("{n}", nf.format(part)).replace("{total}", nf.format(parts))}</span>
      {part < parts ? (
        <Link className="button button-quiet" href={href(chapter.i, part + 1)}>
          {t.nextPart}
          <Icon name="arrow-end" size={16} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  return (
    <section className="section">
      <div className="container reader">
        <header className="chapter-header">
          <p className="muted">
            <Link href={`/${locale}/hadith/${book.slug}`}>
              <Icon name="arrow-start" size={16} /> {bookTitle}
            </Link>
          </p>
          <h1 lang="ar" dir="rtl">
            {chapter.ar}
          </h1>
          {locale === "en" && chapter.en && <p className="chapter-en">{chapter.en}</p>}
          <p className="muted">{t.range.replace("{first}", nf.format(chapter.first)).replace("{last}", nf.format(chapter.last))}</p>
        </header>

        {pager}
        <ol className="hadith-list">
          {hadiths.map((h) => {
            const numberLabel = t.copyNumber.replace("{n}", nf.format(h.n));
            const source = [bookTitle, locale === "ar" ? chapter.ar : chapter.en || chapter.ar, t.copyNumber.replace("{n}", String(h.n))].join(sep);
            const copyText = [h.ar, ...(locale === "en" ? [h.nr, h.en].filter(Boolean) : []), `— ${source}`].join("\n");
            return (
              <li key={h.n} id={`h${h.n}`} className="hadith">
                <HadithActions slug={book.slug} n={h.n} numberLabel={numberLabel} copyText={copyText} labels={{ ...actionLabels, readLabel: t.readLabel.replace("{n}", nf.format(h.n)) }} />
                <p className="hadith-text" lang="ar" dir="rtl">
                  {h.ar}
                </p>
                {locale === "en" && (
                  <div className="hadith-en" lang="en" dir="ltr">
                    <p className="dhikr-label">
                      {t.translation} <span>({t.translatorUnknown})</span>
                    </p>
                    {h.nr && <p className="narrator">{h.nr}</p>}
                    {h.en ? <p>{h.en}</p> : <p className="muted">{t.noTranslation}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {pager}

        <nav className="surah-nav" aria-label={t.chapters}>
          {prevChapter ? (
            <Link href={href(prevChapter.i)}>
              <Icon name="arrow-start" size={16} /> {t.prevChapter}
            </Link>
          ) : (
            <span />
          )}
          {nextChapter ? (
            <Link href={href(nextChapter.i)}>
              {t.nextChapter} <Icon name="arrow-end" size={16} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <HadithSource t={t} manifest={loadHadithManifest()} />
      </div>
    </section>
  );
}
