-- Tazkeer owner-override development import, PostgreSQL 16+
-- Scope: ADR 0002 (docs/decisions/0002-owner-local-import-blocked-datasets.md).
-- These tables hold three datasets whose rights status stays 'blocked':
--   1. Kutub al-Sittah text scraped from Sunnah.com (AhmedBaset/hadith-json)
--   2. Hisn al-Muslim adhkar JSON published by hisnmuslim.com without a licence
--   3. al-Qahtani's Names-of-Allah book content in an MIT-licensed repository
-- Nothing here is cleared for production, public web, VPS, or distribution.
-- Source strings are stored exactly as provided; no normalization is applied.

SET search_path = content, public;

-- The Names-of-Allah book is not a quran/hadith/adhkar edition kind.
-- Register gap noted in docs/13_DATA_COMPLETENESS_REGISTER.md §5.
ALTER TABLE content_editions DROP CONSTRAINT IF EXISTS content_editions_content_kind_check;
ALTER TABLE content_editions ADD CONSTRAINT content_editions_content_kind_check CHECK (content_kind IN (
    'quran_text', 'quran_metadata', 'quran_translation', 'tafsir',
    'hadith', 'adhkar', 'geographic', 'names_of_allah'
));

-- ---------------------------------------------------------------------------
-- 1. Kutub al-Sittah corpus (six collections from hadith-json)
--    Provider shape: one file per book -> metadata + chapters + hadiths.
--    hadith.id is globally unique across the provider's 17 books; idInBook is
--    the per-collection number; chapterId is per book (0 exists in two books,
--    and al-Nasa'i uses the fractional id 35.2 for a chapter inserted between
--    35 and 36), so chapter ids are numeric, not integer.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS collection_books (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    book_id integer NOT NULL,
    arabic_title text NOT NULL,
    english_title text NOT NULL,
    arabic_author text,
    english_author text,
    hadith_count integer NOT NULL CHECK (hadith_count >= 0),
    chapter_count integer NOT NULL CHECK (chapter_count >= 0),
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, book_id)
);

CREATE TABLE IF NOT EXISTS collection_chapters (
    edition_id text NOT NULL,
    book_id integer NOT NULL,
    chapter_id numeric(6,2) NOT NULL,
    arabic_title text NOT NULL,
    english_title text,
    source_order integer NOT NULL DEFAULT 0,
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, book_id, chapter_id),
    FOREIGN KEY (edition_id, book_id)
        REFERENCES collection_books(edition_id, book_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS collection_hadiths (
    edition_id text NOT NULL,
    book_id integer NOT NULL,
    chapter_id numeric(6,2) NOT NULL,
    hadith_id bigint NOT NULL,
    id_in_book integer NOT NULL CHECK (id_in_book > 0),
    arabic_text text NOT NULL,
    english_narrator text,
    english_text text,
    source_order integer NOT NULL DEFAULT 0,
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, hadith_id),
    FOREIGN KEY (edition_id, book_id, chapter_id)
        REFERENCES collection_chapters(edition_id, book_id, chapter_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_collection_hadiths_book ON collection_hadiths(edition_id, book_id, id_in_book);
CREATE INDEX IF NOT EXISTS idx_collection_hadiths_chapter ON collection_hadiths(edition_id, book_id, chapter_id);

-- ---------------------------------------------------------------------------
-- 2. Hisn al-Muslim adhkar (hisnmuslim.com API)
--    Two editions (ar/en). Category and item IDs are provider IDs; item ID 198
--    legitimately appears in two categories, so the item key includes it.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS hisn_categories (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    category_id integer NOT NULL,
    title text NOT NULL,
    audio_url text,
    source_order integer NOT NULL DEFAULT 0,
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, category_id)
);

CREATE TABLE IF NOT EXISTS hisn_items (
    edition_id text NOT NULL,
    category_id integer NOT NULL,
    item_id integer NOT NULL,
    arabic_text text,
    transliteration text,
    translated_text text,
    repeat_count integer,
    audio_url text,
    source_order integer NOT NULL DEFAULT 0,
    source_defect text,
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, category_id, item_id),
    FOREIGN KEY (edition_id, category_id)
        REFERENCES hisn_categories(edition_id, category_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_hisn_items_item ON hisn_items(edition_id, item_id);

-- ---------------------------------------------------------------------------
-- 3. Explanation of the Names of Allah (al-Qahtani book content, JSON export)
--    Quranic ayah strings from the provider are NOT canonical text: they stay
--    in source_payload for provenance only, and the display view reads the
--    Tanzil edition already imported (quran_ayahs).
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS allah_names (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    name_id integer NOT NULL,
    name_plain text,
    name_arabic text NOT NULL,
    meaning text,
    explanation text,
    related_names jsonb,
    book_page integer,
    book_chapter text,
    book_url text,
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, name_id)
);

CREATE TABLE IF NOT EXISTS allah_name_evidence (
    edition_id text NOT NULL,
    name_id integer NOT NULL,
    evidence_type text NOT NULL CHECK (evidence_type IN (
        'quran', 'hadith', 'scholarly_statement', 'source_reference'
    )),
    seq integer NOT NULL,
    evidence_text text,
    source_reference text,
    surah_number smallint CHECK (surah_number IS NULL OR surah_number BETWEEN 1 AND 114),
    ayah_start smallint CHECK (ayah_start IS NULL OR ayah_start > 0),
    ayah_end smallint CHECK (ayah_end IS NULL OR ayah_end >= ayah_start),
    parse_status text NOT NULL CHECK (parse_status IN (
        'parsed', 'range_parsed', 'unparsed', 'null_reference'
    )),
    source_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    PRIMARY KEY (edition_id, name_id, evidence_type, seq),
    FOREIGN KEY (edition_id, name_id)
        REFERENCES allah_names(edition_id, name_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_allah_name_evidence_ref
    ON allah_name_evidence(edition_id, evidence_type, surah_number, ayah_start);

-- ---------------------------------------------------------------------------
-- Review views: joined, read-only presentations for human review.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_collection_hadiths AS
SELECT h.edition_id, h.hadith_id, h.book_id, b.arabic_title AS book_arabic_title,
       b.english_title AS book_english_title, h.id_in_book, h.chapter_id,
       c.arabic_title AS chapter_arabic_title, c.english_title AS chapter_english_title,
       h.arabic_text, h.edition_id IS NOT NULL AND h.arabic_text <> '' AS has_arabic,
       h.english_narrator, h.english_text
FROM collection_hadiths h
JOIN collection_books b ON b.edition_id = h.edition_id AND b.book_id = h.book_id
LEFT JOIN collection_chapters c
  ON c.edition_id = h.edition_id AND c.book_id = h.book_id AND c.chapter_id = h.chapter_id;

CREATE OR REPLACE VIEW v_hisn_items AS
SELECT i.edition_id, i.category_id, cat.title AS category_title,
       i.item_id, i.source_order, i.arabic_text, i.transliteration,
       i.translated_text, i.repeat_count, i.audio_url, i.source_defect
FROM hisn_items i
JOIN hisn_categories cat ON cat.edition_id = i.edition_id AND cat.category_id = i.category_id;

-- Canonical ayah text comes from Tanzil, never from the book's JSON export.
CREATE OR REPLACE VIEW v_allah_name_evidence AS
SELECT e.edition_id, e.name_id, n.name_arabic, e.evidence_type, e.seq,
       e.evidence_text, e.source_reference, e.surah_number, e.ayah_start, e.ayah_end,
       e.parse_status,
       -- Single-ayah references join the Tanzil text; ranges keep their bounds
       -- without composing canonical text from several ayahs here.
       CASE WHEN e.evidence_type = 'quran' AND e.parse_status = 'parsed'
            THEN q.canonical_text END AS quran_text_tanzil,
       CASE WHEN e.evidence_type = 'quran'
            THEN (e.source_payload ->> 'provider_ayah_text') END AS provider_ayah_text_provenance_only
FROM allah_name_evidence e
JOIN allah_names n ON n.edition_id = e.edition_id AND n.name_id = e.name_id
LEFT JOIN quran_ayahs q
  ON q.edition_id = 'tanzil-ar-uthmani-v11'
 AND q.surah_number = e.surah_number
 AND q.ayah_number = COALESCE(e.ayah_start, -1);
