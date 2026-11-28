# 1662 Book of Common Prayer, International Edition, provenance

## Grant on record

On 2026-11-25 Ellen Hsu, Director, Rights and Contracts at InterVarsity Press,
LLC ("IVP"), granted Vitt ("Licensee") non-exclusive, gratis permission to
reproduce and distribute selected Daily Office content from *The 1662 Book of
Common Prayer: International Edition* (IVP Academic, 2021), the "Work", in the
bcp application and its web and desktop builds. The letter below is recorded
verbatim. It is the controlling record of what was licensed.

```text
Dear Vitt,

Thank you for your interest in The 1662 Book of Common Prayer: International Edition and for the detailed information about your project.

InterVarsity Press, LLC ("IVP") hereby grants non-exclusive, gratis permission for Vitt ("Licensee") to reproduce and distribute selected Daily Office content from The 1662 Book of Common Prayer: International Edition (the "Work") within the bcp application and related desktop and web-based versions of the application (the "App"), subject to the following conditions:

Scope of Permission. Permission is granted for non-commercial use in the English language only. This permission extends solely to the Daily Office materials described in your request, including Morning and Evening Prayer, any shorter daily offices, associated prayers, canticles, collects, rubrics, and the appointed Psalter text. This permission does not authorize reproduction of the Communion service or the Work as a whole.

Electronic Distribution. The authorized content may be stored electronically within the App and distributed as part of the free web application and free desktop application builds. This permission does not extend to any commercial exploitation, sale, licensing, or paid distribution of the content.

Term. Permission is granted for a term of six months, after which the content may continue to be distributed and made available with the understanding that the content shall be removed from the App, website, source repository, and any future distributions upon the request of IVP or the current copyright holder.

Credit Line. The following credit line must appear within the App and in any associated source repository or documentation accompanying the licensed text:

From The 1662 Book of Common Prayer: International Edition (IVP Academic, 2021). All rights to new material and updated language reserved. Churches and similar ministries are welcome to reproduce sections for use in bulletins or other resources for use in worship services provided they include a credit line. Please contact InterVarsity Press to request permission for all other uses, including all commercial uses: permissions@ivpress.com.

Link to Source. A link to the following page shall be included within the App or associated documentation and maintained by the Licensee:

https://www.ivpress.com/the-1662-book-of-common-prayer

Third-Party Rights. This permission does not apply to any part or selection of copyrighted material from other sources that may be found in the Work.

United Kingdom Rights. Rights to distribute the Work within the United Kingdom are controlled by Crown copyright and are specifically excluded from this permission. Licensee is responsible for determining whether any measures are necessary to comply with this restriction.

Source Text. Licensee may derive the authorized text from the published edition or from the text made available at ie.dailyoffice1662.com. IVP is unable to provide a separate electronic source file.

Source Repository. The authorized text may be included in a public source repository associated with the App, provided that the text is clearly identified as copyrighted material licensed by permission and is not represented as being covered by the repository's open-source software license.

Please note that any use beyond the scope described above, including commercial use or reproduction of additional portions of the Work, will require separate written permission.

Thank you for your care in seeking permission before proceeding. Please let me know if you have any questions regarding these terms.

Blessings,

Ellen

Ellen Hsu
Director, Rights & Contracts
ehsu@ivpress.com

ivpress.com

ivp logo

IVP New Titles Catalog (Trade)
IVP Academic Catalog
IVP Translations and Subsidiary Rights

Physical Address: 1001 Warrenville Rd, Suite 300, Lisle, IL 60532, USA.
Mailing Address: P.O. Box 1400, Downers Grove, IL 60515, USA.
```

## How the conditions are applied

- **Scope.** Only the Daily Office shell is vendored: Morning and Evening
  Prayer fixed texts, canticles, collects, prayers, and the appointed Psalter
  text. No Communion service and no reproduction of the Work as a whole. The
  biblical text of the lessons is not vendored; the app renders lessons from
  the KJV and KJVA modules it already ships. Shorter daily offices are inside
  the grant but no authorized electronic source is available, so they are
  deferred until a printed source can be transcribed.
- **Distribution.** The IE text ships only in the free web and free desktop
  builds. It is never sold or placed behind a paywall. The Ko-fi support link
  is a donation link, not a sale of the text.
- **Term.** The six-month term runs from 2026-11-25 to 2027-05-25. After that
  date the content may continue to be distributed unless IVP or the current
  copyright holder asks for removal. This is a grace period, not an expiry:
  there is no renewal step and no automatic deletion on 2027-05-25.
- **Credit and link.** The exact credit line appears in this repository in
  `public/licenses/THIRD-PARTY-NOTICES.txt` and in the app's About screen. The
  required product link is maintained in both places.
- **Third-party material.** Nothing beyond the licensed Daily Office material
  is extracted from the Work.
- **United Kingdom.** UK distribution rights are controlled by Crown copyright
  and are excluded. No geo-blocking is added, matching the existing posture
  for KJV and the historical 1662 text in this static offline app. IVP does
  not require country checks and only discloses the gap. A specific request
  from IVP or the copyright holder is handled under the removal runbook below.
- **Source text.** The text is derived from `https://ie.dailyoffice1662.com/`,
  with exact URLs and fetch dates recorded in the extraction log below. IVP
  does not supply a separate electronic source file.
- **Source repository.** This directory is public and its text is explicitly
  licensed by permission. The repository MIT license applies to software only
  and does not cover the text here, as stated in `README.md`.

## Authorized sources

- Published edition: *The 1662 Book of Common Prayer: International Edition*,
  IVP Academic, 2021, edited by David Bray and Christopher Keane.
- Electronic source: `https://ie.dailyoffice1662.com/`, endpoints
  `/mp.php?date=YYYY-MM-DD` and `/ep.php?date=YYYY-MM-DD`.
- Product and required link: `https://www.ivpress.com/the-1662-book-of-common-prayer`.
- Permissions contact: `permissions@ivpress.com`.

The appointment tables (calendar, daily lessons, proper lessons, proper
psalms, and the monthly psalter cycle) are reused from the public-domain
`vendor/bcp1662/` tables. The IE daily Table of Lessons is the original 1662
one. Only the wording of the IE office texts is stored here.

## Extraction log

### 2026-11-26, first harvest

`scripts/fetch-bcp1662ie.ts` fetched 365 Morning Prayer dates from
2026-11-29 through 2027-11-27 for the variable propers, plus 31 Evening Prayer
dates in June 2027 for the evening fixed texts and the monthly psalter cycle.
The complete list of 396 URLs is in `extract.log` beside this file. Fetched
pages were cached outside the repository so a rerun does not refetch them.

Parsing rules: `main-rect doh` divs split the office into named sections;
`qa` divs hold versicles, responses, collects, and prayers; `verse` divs hold
canticle and psalm lines; `scap` spans for the divine name become plain text;
two-column `<br>` pairs map to minister and people lines, with speaker
attribution for single lines inferred from the surrounding sequence. Scripture
lesson sections are ignored because the app renders them from KJV modules.
Proper collect names come from each page's liturgical label because the collect
heading only says "Collect of the Day". The Athanasian Creed was taken from
Christmas Day, 2026-12-25.

Coverage: all 150 psalms, contiguous verse numbers, zero conflicting readings
between dates; 11 opening sentences, 292 proper collects, and 102 litany
lines. No IE psalm was backfilled from the historical Coverdale wording. The
litany was harvested from the authorized MP page and is surfaced as the IE
Litany. Proper collects were later filled in for every date in the covered
year; see the gap-fill section above.

No files had been vendored before 2026-11-25. Later harvests append a new dated
section here and update `extract.log`.

### 2026-11-28, proper-collect gap fill

The first harvest began on 2026-11-29 and matched only the singular
"Collect of the Day" heading, leaving 76 dates in the covered year
without a vendored collect. The missing dates were re-fetched from the
authorized MP endpoint, parsing both the singular and plural headings.
Added 76 proper collects, 368 total.
Labels recur across years, so uniqueness is keyed by name and date.

### 2026-11-28, canticle and prayer gap fill

The first harvest took the occasional prayers from the Evening Prayer page
only and took the first canticle from one date, so the Morning Prayer-only
"A Prayer for All Conditions of Men" and the Benedicite appointed on some
Sundays were missing. Both were fetched from the authorized MP pages
(`mp.php?date=2026-11-28` and `mp.php?date=2026-11-29`), vendored with their
pretty and minified twins, and added to the harvester so a full rerun keeps
them. Benedicite is suggested after the first lesson in Advent and from
Septuagesima through Holy Week, matching the source pages.

## If permission is withdrawn

If IVP or the copyright holder asks for removal, do all of the following in
one commit, record the request and its date in the commit message and
changelog, and do not argue the six-month clause:

1. Delete `src/lib/content/vendor/bcp1662ie/` and `scripts/fetch-bcp1662ie.ts`.
2. Revert the edition id from the type, tradition map, sidebar options,
   dispatch sites, and content selectors. Stored `bcp-edition` values of
   `1662ie` then fall back to `1979` on next load, with no migration.
3. Remove the IE sections from `THIRD-PARTY-NOTICES.txt`, `AboutScreen.tsx`,
   `README.md`, and `package.json`.
4. Delete the IE composer, view, tests, and check script.
5. Bump the version and ship a release that no longer contains the text,
   because the grant names future distributions.
