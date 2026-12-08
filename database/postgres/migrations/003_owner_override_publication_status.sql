-- Tazkeer content catalogue: record an owner override for publication.
-- Scope: ADR 0003 (docs/decisions/0003-owner-override-publication-blocked-datasets.md).
--
-- 'owner_override_publish' means the project owner approved publication at the
-- owner's personal responsibility WITHOUT rights-holder permission on record.
-- It is deliberately distinct from 'checked_open' / 'checked_conditional', so
-- no query, export or release gate can mistake it for a rights clearance.
-- scholarly_status is not changed by this migration.

BEGIN;

SET search_path = content, public;

ALTER TABLE content_editions DROP CONSTRAINT content_editions_source_terms_status_check;
ALTER TABLE content_editions ADD CONSTRAINT content_editions_source_terms_status_check
    CHECK (source_terms_status IN (
        'checked_open', 'checked_conditional', 'needs_review', 'blocked',
        'owner_override_publish'
    ));

UPDATE content_editions
   SET source_terms_status = 'owner_override_publish',
       development_status  = 'pending_review'
 WHERE edition_id IN (
        'kutub-sittah-hadith-json-70b83d6',
        'hisnmuslim-ar-snapshot-20261208',
        'hisnmuslim-en-snapshot-20261208',
        'names-of-allah-2dbe498'
 )
   AND source_terms_status = 'blocked';

COMMIT;
