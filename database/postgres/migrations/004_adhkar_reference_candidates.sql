-- Tazkeer content catalogue: proposed source references for Hisn al-Muslim items.
-- Scope: ADR 0005 owner decision 2 — Hisn al-Muslim is the adhkar base; missing
-- references are taken from matching HadeethEnc entries (or the Quran for
-- Quranic passages) ONLY after scholarly-reviewer confirmation.
--
-- Rows here are machine-generated *candidates*. They never modify source text,
-- and a candidate must not be displayed as a reference while status = 'proposed'.

BEGIN;

SET search_path = content, public;

CREATE TABLE IF NOT EXISTS adhkar_reference_candidates (
    hisn_edition_id  text    NOT NULL REFERENCES content_editions (edition_id),
    hisn_category_id integer NOT NULL,
    hisn_item_id     integer NOT NULL,
    target_kind      text    NOT NULL CHECK (target_kind IN ('hadeethenc', 'quran')),
    target_edition_id text   NOT NULL REFERENCES content_editions (edition_id),
    target_id        text    NOT NULL,   -- HadeethEnc hadith_id, or 'surah:ayah[-ayah]'
    candidate_rank   smallint NOT NULL CHECK (candidate_rank > 0),
    score            numeric(5, 4) NOT NULL CHECK (score >= 0 AND score <= 1),
    match_class      text    NOT NULL CHECK (match_class IN ('strong', 'partial', 'weak')),
    method           text    NOT NULL,
    method_version   text    NOT NULL,
    status           text    NOT NULL DEFAULT 'proposed'
        CHECK (status IN ('proposed', 'confirmed', 'rejected')),
    reviewed_by      text,
    reviewed_at      timestamptz,
    review_note      text,
    created_at       timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (hisn_edition_id, hisn_category_id, hisn_item_id, target_kind, target_id),
    CHECK ((status = 'proposed') = (reviewed_by IS NULL AND reviewed_at IS NULL))
);

CREATE INDEX IF NOT EXISTS adhkar_reference_candidates_item_idx
    ON adhkar_reference_candidates (hisn_edition_id, hisn_category_id, hisn_item_id, candidate_rank);

-- Only reviewer-confirmed links may be used as a displayed reference.
CREATE OR REPLACE VIEW v_hisn_confirmed_references AS
SELECT c.hisn_edition_id, c.hisn_category_id, c.hisn_item_id, c.target_kind, c.target_id,
       h.attribution, h.grade, h.source_reference,
       c.reviewed_by, c.reviewed_at
  FROM adhkar_reference_candidates c
  LEFT JOIN hadith_entries h
         ON c.target_kind = 'hadeethenc'
        AND h.edition_id = c.target_edition_id
        AND h.hadith_id::text = c.target_id
 WHERE c.status = 'confirmed';

COMMIT;
