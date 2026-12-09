# Sources and Credits Page — Draft Content

**Status:** Draft for owner and rights review. It is not final page copy, and it grants no rights.
**Prepared:** 8 December 2026
**Use:** content for the public “Sources and credits / المصادر والإسناد” page on the website and in the app. Every source that a release ships must appear here. A source that is not shipped must not be listed as if it were.

## 1. Rules for this page

- Include a source only when its content or code ships in that release.
- The Tanzil notice in §2.1 must be reproduced **verbatim and unchanged**. Its own terms require this. An Arabic explanation may be shown next to it, but not in place of it.
- Show each edition's version or date, because several providers require it.
- Show owner-override content (§3) only with an accurate description of its status, as the owner directs. Never claim permission that is not on record.

## 2. Sources with published terms

### 2.1 Quran text — Tanzil Project

Reproduce this block verbatim. It is copied from the header of the imported file `quran-uthmani-v1.1.xml`:

```
Tanzil Quran Text (Uthmani, Version 1.1)
Copyright (C) 2007-2026 Tanzil Project
License: Creative Commons Attribution 3.0

This copy of the Quran text is carefully produced, highly
verified and continuously monitored by a group of specialists
at Tanzil Project.

TERMS OF USE:

- Permission is granted to copy and distribute verbatim copies
  of this text, but CHANGING IT IS NOT ALLOWED.

- This Quran text can be used in any website or application,
  provided that its source (Tanzil Project) is clearly indicated,
  and a link is made to tanzil.net to enable users to keep
  track of changes.

- This copyright notice shall be included in all verbatim copies
  of the text, and shall be reproduced appropriately in all files
  derived from or containing substantial portion of this text.

Please check updates at: http://tanzil.net/updates/
```

Required link: https://tanzil.net

Arabic explanatory line, shown alongside the notice: «نص القرآن الكريم من مشروع تنزيل (الرسم العثماني، الإصدار 1.1)، يُعرض كما هو دون أي تعديل. لمتابعة التحديثات: tanzil.net»

### 2.2 Quran translation and tafsir — QuranEnc

| Item | English credit | Arabic credit |
|---|---|---|
| English translation | “English translation: Rowwad Translation Center, via QuranEnc.com, version 1.0.21.” | «الترجمة الإنجليزية: مركز رواد الترجمة، عبر موقع QuranEnc.com، الإصدار 1.0.21.» |
| Arabic tafsir | “Arabic tafsir: At-Tafsir Al-Muyassar, via QuranEnc.com, version 1.0.1.” | «التفسير: التفسير الميسر، عبر موقع QuranEnc.com، الإصدار 1.0.1.» |

Condition recorded in the source register: name QuranEnc, the publisher/work and the exact version, and keep the text unchanged. Whether these terms cover public web display and search indexing is **not yet confirmed**; see `docs/13` §7.8.

### 2.3 Hadith and adhkar encyclopedia — HadeethEnc

- English: “Hadith content and translations: HadeethEnc.com (Encyclopedia of Translated Prophetic Hadiths), snapshot of 8 December 2026.”
- Arabic: «الأحاديث وترجماتها: موسوعة الأحاديث النبوية المترجمة HadeethEnc.com، نسخة 8 ديسمبر 2026.»

Recorded conditions: no modification, addition or deletion; credit HadeethEnc.com; cite the version; update to the latest version; no inappropriate advertisements. Web and indexing coverage is not yet confirmed.

### 2.4 Places — GeoNames

- English: “City and country data: GeoNames (geonames.org), licensed under CC BY 4.0.”
- Arabic: «بيانات المدن والدول: GeoNames ‏(geonames.org)، بترخيص CC BY 4.0.»
- Required link: https://creativecommons.org/licenses/by/4.0/

### 2.5 Calculation software and reference data (only if shipped)

Shipped on the website since 8 December 2026: Adhan 4.4.6 (licence text served at `/licenses/adhan-js-LICENSE.txt`) and a GeoNames extract (`web/public/data/cities-v1.json`, built by `scripts/build_web_prayer_data.py`). Also shipped: the Umm al-Qura month table from hijridate (`packages/core/src/hijri/ummalqura.json`, built by `scripts/build_web_hijri_data.py`; licence text at `/licenses/hijridate-LICENSE.txt`), used for the Hijri date and the Qibla page's shared location. All are credited on `/ar/credits` and `/en/credits`.

| Component | Credit | Licence |
|---|---|---|
| Prayer-time calculation | “Prayer times calculated with Adhan (batoulapps/adhan-js).” | MIT. Include the licence text in the shipped notices. |
| Umm al-Qura month table | “Umm al-Qura calendar data from hijridate by Mohammed Alshehri.” | MIT. Include the licence text. |
| Quran font (if Amiri Quran is approved) | “Quran font: Amiri Quran, by The Amiri Project Authors.” | SIL Open Font License 1.1. Ship `OFL.txt` with the font. |

### 2.6 Website photographs

The website's decorative photos come from Wikimedia Commons. Each one is recorded with title, author, licence, source page and checksums in `web/src/assets/images/credits.json`, and credited on the live page `/ar/credits` and `/en/credits`. The test `web/tests/images.test.ts` fails if a photo is added without a record.

| Use | Photo | Author | Licence |
|---|---|---|---|
| Home hero | Silhouette of Badshahi Mosque at sunset | Siraj Ul Hassan | CC BY-SA 3.0 |
| Prayer times card | Silhouette of the New Mosque in Istanbul | Vladimir Pankratov | CC BY-SA 4.0 |
| Qibla card | Duna en Sossusvlei, Namibia, 2018-08-06, DD 002 | Diego Delso | CC BY-SA 4.0 |
| Quran card | Great Mosque of Kairouan - arches of the north portico of the courtyard | James Sharp | CC BY-SA 2.0 |
| Hadith card | Egypt, Cairo, The courtyard of Al-Azhar | Vyacheslav Argenberg | CC BY 4.0 |
| Adhkar card | Misbaha 00 (12) | لا روسا | CC BY-SA 4.0 |
| Names of Allah card | The Ramadan Crescent Shining in the Sky with a Lantern | Montzr 1 | CC BY-SA 4.0 |
| Hijri card | Waxing crescent moon setting over Tuntorp 1 | W.carter | CC BY-SA 4.0 |

Selection rules applied: no identifiable people in close view, no readable calligraphy or Quran/hadith text in the photo, and calm, warm images that fit Warm Archive. Changes: resized by the Wikimedia thumbnailer and cropped on display; this is stated on the credits page, as CC BY-SA requires.

Pexels (licence and Terms of Service last updated 20 October 2026, checked 8 December 2026) is also acceptable: no attribution is required, but its terms forbid scraping and bulk copying, so selection must go through the official Pexels API with a key kept in `web/.env.local`, or by hand. Record each Pexels photo in the same manifest with licence `Pexels License`.

## 3. Owner-override content (ADR 0003): describe accurately

The register records **no rights-holder permission** for these items (ADR 0003). Neutral credit lines follow. The owner decides whether and how to display this content, but the credit must not state or imply that permission was granted.

| Content | English credit | Arabic credit |
|---|---|---|
| Kutub al-Sittah | “Hadith collections: text as published on Sunnah.com, obtained via the AhmedBaset/hadith-json project.” | «كتب الحديث الستة: النص كما هو منشور على موقع Sunnah.com، عن طريق مشروع AhmedBaset/hadith-json.» |
| Hisn al-Muslim | “Adhkar: from *Hisn al-Muslim* by Shaykh Saeed bin Ali bin Wahf al-Qahtani; text and translation via hisnmuslim.com.” | «الأذكار: من كتاب «حصن المسلم» للشيخ سعيد بن علي بن وهف القحطاني؛ النص والترجمة عن موقع hisnmuslim.com.» |
| Names of Allah | “Names of Allah explanation: *Sharh Asma' Allah al-Husna fi Daw' al-Kitab wa al-Sunnah* by Shaykh Saeed bin Ali bin Wahf al-Qahtani (Safir Press, Riyadh).” | «شرح أسماء الله الحسنى في ضوء الكتاب والسنة، للشيخ سعيد بن علي بن وهف القحطاني (مطبعة سفير، الرياض).» |

When written permission arrives, replace these rows with the exact attribution wording the rights holder requires.

## 4. Statements the page should also carry

- Prayer times: “Prayer times are calculated estimates using the method shown. They may differ from your local official timetable.” / «مواقيت الصلاة محسوبة تقديريًا وفق الطريقة الموضحة، وقد تختلف عن التقويم الرسمي المحلي.»
- Hijri dates: “Hijri dates are calculated and may differ by a day from your country's official announcement.” / «التاريخ الهجري محسوب، وقد يختلف بيوم عن الإعلان الرسمي في بلدك.»
- A link to report a content error, connected to the correction workflow in `docs/04_CONTENT_GOVERNANCE.md`.
