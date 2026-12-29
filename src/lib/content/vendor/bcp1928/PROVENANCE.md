# 1928 US BCP, vendored content provenance

Status: not started (2026-12-11). Directory scaffolded for 1928 edition work.

This content is based on the 1928 Book of Common Prayer of the Protestant Episcopal Church in the United States of America. This project is independent and is not endorsed by The Episcopal Church.

## Rights basis

The 1928 US BCP was published in 1928. Under US law, works published 1928-1977 with copyright notice required timely renewal to remain under copyright; a 1928 work not renewed is in the public domain in the United States. The reuse basis for this specific vendored content must be documented before redistribution: record renewal-status findings as far as practicable and/or record permission/clarification from the rights holder (TEC/Church Publishing/Church Pension Fund context). Until that is recorded, this directory is a work-in-progress extraction target, not a cleared redistribution.

Reference note: Justus Anglican copyright note, http://justus.anglican.org/resources/bcp/copyrights.html

## Primary witness (planned)

| Field | Value |
| --- | --- |
| Title | The Book of Common Prayer (1928, Protestant Episcopal Church in the USA) |
| URL | http://justus.anglican.org/resources/bcp/1928/BCP_1928.htm |
| Method | TBD (extract from structured Justus HTML/text and verify against scanned/printed witness) |
| Lectionary variant | TBD (1928 original and/or 1945 revision; must be explicit) |

## Cross-check sources (planned)

- Scanned 1928/Standard Book printings linked from Justus (witness verification)
- Internet Archive / Google Books scans where useful

## Files

| File | Contents | Status |
| --- | --- | --- |
| `office-text/offices.json` | Morning/Evening Prayer opening sentences and core fixed prayers (confession, absolution, Lord's Prayer, Gloria, Apostles' Creed, general thanksgiving, Chrysostom, grace, peace/grace/aid collects, civil/clergy/all-conditions prayers) | partial, work in progress |
| `office-text/canticles.json` | Core MP/EP canticles (Te Deum, Benedictus es, Benedicite, Benedictus, Jubilate, Magnificat, Cantate Domino, Nunc Dimittis, Deus misereatur) | partial, work in progress |
| `office-text/litany.json` | The Litany (main litany lines; Penitential Office not included) | partial, rough parse, work in progress |
| `psalter.json` | 1928 Psalter (Coverdale tradition, 150 psalms) auto-extracted from Justus Psalms1-3 HTML | improved rough extraction, needs cleanup/verification (footnote markers and some verse splits remain) |

Every table should have a minified twin when complete.

## Notes

- 1928 is a one-year daily office lectionary, distinct from the 1979 two-year DOL.
- The 1945 lectionary revision changed appointed psalms/lessons while the 1928 prayer book remained in use; any vendored lectionary must identify which form it represents.
