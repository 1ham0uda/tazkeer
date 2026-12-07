-- Tazkeer content catalog, PostgreSQL 16+
-- Source text fields are stored exactly as provided. This migration does not
-- authorize production publication; releases stay in development_staging.

CREATE SCHEMA IF NOT EXISTS content;
SET search_path = content, public;

CREATE TABLE IF NOT EXISTS content_sources (
    source_id text PRIMARY KEY,
    display_name text NOT NULL,
    source_url text NOT NULL,
    licence_name text NOT NULL,
    licence_url text NOT NULL,
    attribution_text text NOT NULL,
    api_base_url text,
    sync_notes text NOT NULL,
    checked_on date NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS content_editions (
    edition_id text PRIMARY KEY,
    source_id text NOT NULL REFERENCES content_sources(source_id),
    content_kind text NOT NULL CHECK (content_kind IN (
        'quran_text', 'quran_metadata', 'quran_translation', 'tafsir',
        'hadith', 'adhkar', 'geographic'
    )),
    language_code text NOT NULL,
    display_title text NOT NULL,
    source_version text NOT NULL,
    source_resource_id text,
    source_url text NOT NULL,
    api_endpoint text,
    source_terms_status text NOT NULL DEFAULT 'checked_conditional'
        CHECK (source_terms_status IN ('checked_open', 'checked_conditional', 'needs_review', 'blocked')),
    scholarly_status text NOT NULL DEFAULT 'not_started'
        CHECK (scholarly_status IN ('not_started', 'in_review', 'approved', 'rejected')),
    development_status text NOT NULL DEFAULT 'development_staging'
        CHECK (development_status IN ('development_staging', 'pending_review', 'approved', 'retired')),
    update_policy text NOT NULL,
    usage_notes text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS content_releases (
    release_id text PRIMARY KEY,
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    release_label text NOT NULL,
    retrieved_at timestamptz NOT NULL,
    release_sha256 char(64) NOT NULL,
    record_count integer NOT NULL CHECK (record_count >= 0),
    release_status text NOT NULL DEFAULT 'development_staging'
        CHECK (release_status IN ('development_staging', 'pending_review', 'approved', 'retired')),
    notes text NOT NULL DEFAULT '',
    UNIQUE (edition_id, release_label)
);

CREATE TABLE IF NOT EXISTS content_release_artifacts (
    artifact_id bigserial PRIMARY KEY,
    release_id text NOT NULL REFERENCES content_releases(release_id) ON DELETE CASCADE,
    relative_path text NOT NULL,
    source_url text NOT NULL,
    sha256 char(64) NOT NULL,
    byte_count bigint NOT NULL CHECK (byte_count >= 0),
    record_count integer CHECK (record_count IS NULL OR record_count >= 0),
    UNIQUE (release_id, relative_path)
);

CREATE TABLE IF NOT EXISTS quran_surahs (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    metadata_edition_id text NOT NULL REFERENCES content_editions(edition_id),
    surah_number smallint NOT NULL CHECK (surah_number BETWEEN 1 AND 114),
    arabic_name text NOT NULL,
    transliterated_name text NOT NULL,
    english_name text NOT NULL,
    ayah_count smallint NOT NULL CHECK (ayah_count > 0),
    global_start_index integer NOT NULL CHECK (global_start_index >= 0),
    revelation_type text NOT NULL,
    revelation_order smallint NOT NULL,
    ruku_count smallint NOT NULL,
    PRIMARY KEY (edition_id, surah_number)
);

CREATE TABLE IF NOT EXISTS quran_ayahs (
    edition_id text NOT NULL,
    surah_number smallint NOT NULL,
    ayah_number smallint NOT NULL CHECK (ayah_number > 0),
    global_ayah_number integer NOT NULL CHECK (global_ayah_number > 0),
    canonical_text text NOT NULL,
    PRIMARY KEY (edition_id, surah_number, ayah_number),
    UNIQUE (edition_id, global_ayah_number),
    FOREIGN KEY (edition_id, surah_number)
        REFERENCES quran_surahs(edition_id, surah_number) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quran_divisions (
    edition_id text NOT NULL,
    quran_text_edition_id text NOT NULL,
    division_type text NOT NULL CHECK (division_type IN ('juz', 'hizb_quarter', 'manzil', 'ruku', 'page')),
    division_number smallint NOT NULL CHECK (division_number > 0),
    surah_number smallint NOT NULL,
    ayah_number smallint NOT NULL,
    PRIMARY KEY (edition_id, division_type, division_number),
    FOREIGN KEY (edition_id) REFERENCES content_editions(edition_id),
    FOREIGN KEY (quran_text_edition_id, surah_number, ayah_number)
        REFERENCES quran_ayahs(edition_id, surah_number, ayah_number) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quran_sajdas (
    edition_id text NOT NULL,
    quran_text_edition_id text NOT NULL,
    sajda_number smallint NOT NULL CHECK (sajda_number > 0),
    surah_number smallint NOT NULL,
    ayah_number smallint NOT NULL,
    sajda_type text NOT NULL,
    PRIMARY KEY (edition_id, sajda_number),
    FOREIGN KEY (edition_id) REFERENCES content_editions(edition_id),
    FOREIGN KEY (quran_text_edition_id, surah_number, ayah_number)
        REFERENCES quran_ayahs(edition_id, surah_number, ayah_number) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quran_verse_translations (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    quran_text_edition_id text NOT NULL,
    surah_number smallint NOT NULL,
    ayah_number smallint NOT NULL,
    source_record_id bigint,
    translated_text text NOT NULL,
    footnotes text,
    PRIMARY KEY (edition_id, surah_number, ayah_number),
    FOREIGN KEY (quran_text_edition_id, surah_number, ayah_number)
        REFERENCES quran_ayahs(edition_id, surah_number, ayah_number) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quran_verse_tafsirs (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    quran_text_edition_id text NOT NULL,
    surah_number smallint NOT NULL,
    ayah_number smallint NOT NULL,
    source_record_id bigint,
    tafsir_text text NOT NULL,
    footnotes text,
    PRIMARY KEY (edition_id, surah_number, ayah_number),
    FOREIGN KEY (quran_text_edition_id, surah_number, ayah_number)
        REFERENCES quran_ayahs(edition_id, surah_number, ayah_number) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hadith_categories (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    category_id integer NOT NULL,
    title text,
    source_count integer NOT NULL DEFAULT 0,
    parent_category_id integer,
    source_payload jsonb NOT NULL,
    PRIMARY KEY (edition_id, category_id)
);

CREATE TABLE IF NOT EXISTS hadith_entries (
    edition_id text NOT NULL REFERENCES content_editions(edition_id),
    hadith_id bigint NOT NULL,
    language_code text NOT NULL,
    title text,
    arabic_text text,
    display_text text,
    explanation text,
    hints text,
    vocabulary_meanings text,
    grade text,
    attribution text,
    source_reference text,
    source_order integer NOT NULL DEFAULT 0,
    provider_version integer,
    is_current boolean,
    source_payload jsonb NOT NULL,
    PRIMARY KEY (edition_id, hadith_id)
);

CREATE TABLE IF NOT EXISTS hadith_category_entries (
    edition_id text NOT NULL,
    category_id integer NOT NULL,
    hadith_id bigint NOT NULL,
    PRIMARY KEY (edition_id, category_id, hadith_id),
    FOREIGN KEY (edition_id, category_id)
        REFERENCES hadith_categories(edition_id, category_id) ON DELETE CASCADE,
    FOREIGN KEY (edition_id, hadith_id)
        REFERENCES hadith_entries(edition_id, hadith_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS content_feature_categories (
    edition_id text NOT NULL,
    category_id integer NOT NULL,
    feature_key text NOT NULL CHECK (feature_key IN ('adhkar', 'prayer_learning')),
    display_order smallint NOT NULL DEFAULT 0,
    PRIMARY KEY (edition_id, category_id, feature_key),
    FOREIGN KEY (edition_id, category_id)
        REFERENCES hadith_categories(edition_id, category_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS geo_countries (
    country_code char(2) PRIMARY KEY,
    iso3 char(3),
    iso_numeric char(3),
    country_name text NOT NULL,
    capital text,
    area_km2 numeric,
    population bigint,
    continent_code char(2),
    top_level_domain text,
    currency_code text,
    currency_name text,
    calling_code text,
    postal_code_format text,
    postal_code_regex text,
    languages text,
    geoname_id integer UNIQUE,
    neighbours text,
    equivalent_fips_code text
);

CREATE TABLE IF NOT EXISTS geo_places (
    geoname_id integer PRIMARY KEY,
    place_name text NOT NULL,
    ascii_name text NOT NULL,
    alternate_names text,
    latitude numeric(10, 7) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude numeric(10, 7) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    feature_class char(1) NOT NULL,
    feature_code text NOT NULL,
    country_code char(2),
    alternate_country_codes text,
    admin1_code text,
    admin2_code text,
    admin3_code text,
    admin4_code text,
    population bigint NOT NULL DEFAULT 0,
    elevation_m integer,
    digital_elevation_m integer,
    timezone_id text,
    modified_on date,
    FOREIGN KEY (country_code) REFERENCES geo_countries(country_code)
);

CREATE INDEX IF NOT EXISTS idx_quran_ayahs_global ON quran_ayahs(edition_id, global_ayah_number);
CREATE INDEX IF NOT EXISTS idx_hadith_categories_parent ON hadith_categories(edition_id, parent_category_id);
CREATE INDEX IF NOT EXISTS idx_hadith_category_entries_hadith ON hadith_category_entries(edition_id, hadith_id);
CREATE INDEX IF NOT EXISTS idx_geo_places_country_name ON geo_places(country_code, place_name);
CREATE INDEX IF NOT EXISTS idx_geo_places_population ON geo_places(population DESC);

CREATE OR REPLACE VIEW v_quran_reader AS
SELECT a.edition_id, a.surah_number, s.arabic_name, s.english_name,
       a.ayah_number, a.global_ayah_number, a.canonical_text,
       tr.translated_text, tr.footnotes,
       tf.tafsir_text, tf.footnotes AS tafsir_footnotes
FROM quran_ayahs a
JOIN quran_surahs s USING (edition_id, surah_number)
LEFT JOIN quran_verse_translations tr
  ON tr.quran_text_edition_id = a.edition_id
 AND tr.surah_number = a.surah_number AND tr.ayah_number = a.ayah_number
 AND tr.edition_id = 'quranenc-en-rowwad-v1'
LEFT JOIN quran_verse_tafsirs tf
  ON tf.quran_text_edition_id = a.edition_id
 AND tf.surah_number = a.surah_number AND tf.ayah_number = a.ayah_number
 AND tf.edition_id = 'quranenc-ar-muyassar-v1';

CREATE OR REPLACE VIEW v_adhkar_source_entries AS
SELECT DISTINCT e.edition_id, e.language_code, e.hadith_id,
       e.title, e.arabic_text, e.display_text, e.explanation,
       e.grade, e.attribution, e.source_reference, c.title AS source_category
FROM hadith_entries e
JOIN hadith_category_entries m USING (edition_id, hadith_id)
JOIN content_feature_categories f USING (edition_id, category_id)
JOIN hadith_categories c USING (edition_id, category_id)
WHERE f.feature_key = 'adhkar';

RESET search_path;
