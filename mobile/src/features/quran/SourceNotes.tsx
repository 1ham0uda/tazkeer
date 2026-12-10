// Source notes for the Quran text and for the tafsir and translation, as on
// the website (SourceNote, NotesSource): Tanzil link, version, font note and
// Tanzil's full notice; QuranEnc link, versions, and the review note.
import { useState } from "react";
import { Linking, Text } from "react-native";
import { notesManifest } from "@/content/notes";
import { loadSurah, quranManifest } from "@/content/quran";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { SITE } from "@/lib/site";
import { Button, LinkedText, Txt } from "@/lib/ui";

export function QuranSourceNote() {
  const { t, colors } = usePrefs();
  const [open, setOpen] = useState(false);
  const q = t.quran;
  const m = quranManifest();
  return (
    <>
      <LinkedText template={`${q.source} {site} · ${fill(q.version, { version: m.quran.edition.source_version })}`} token="{site}" label="tanzil.net" url="https://tanzil.net" />
      <Txt tone="secondary" size="small">{fill(q.fontNote, { font: m.font.version })}</Txt>
      <Button kind="link" label={q.noticeTitle} onPress={() => setOpen((v) => !v)} />
      {open && (
        <Text style={{ color: colors.textSecondary, fontFamily: "Courier", fontSize: 12, lineHeight: 17, writingDirection: "ltr", textAlign: "left", direction: "ltr" } as never}>
          {loadSurah(1).notice.trim()}
        </Text>
      )}
    </>
  );
}

export function NotesSourceNote() {
  const { t, locale } = usePrefs();
  const n = t.quran.notes;
  const m = notesManifest().notes;
  return (
    <>
      <LinkedText template={fill(n.source, { tv: m.translation.source_version, fv: m.tafsir.source_version, site: "\u0000" })} token={"\u0000"} label="QuranEnc.com" url="https://quranenc.com" />
      <Txt tone="secondary" size="small">{n.translationNote}</Txt>
      <Txt tone="secondary" size="small">{n.reviewNote}</Txt>
      <Button kind="link" label={t.app.report} onPress={() => void Linking.openURL(`${SITE}/${locale}/contact`)} />
    </>
  );
}
