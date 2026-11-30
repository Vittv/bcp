<!-- release-date: 2026-11-29 -->

## Features

- 1662ie: add the International Edition as a fourth book, with its own edition type, calendar and selectors.
- 1662ie: render Morning and Evening Prayer and the Litany from the licensed IVP text, with the edition's canticles, proper collects and Benedicite appointments.
- 1662ie: label the edition on feast, reference and lectionary pages, and link the IVP lectionary from the reference pages.
- 1662ie: add a multi-select Prayers for Mission picker with the three prayers the book prints by default, and a reset chip at the end of each office.
- settings: add a Sources section that gathers the attribution for each edition's text.
- shell: add a Ko-fi footer link with hover tooltips.

## Improvements

- 1979: bring the special-day title in the office masthead and lectionary in line with the other editions, below the edition line and in the same serif voice.

## Fixes

- content: use the day's appointed Second Lesson when a Sunday or feast proper appoints only the First.
- content: print the Gloria Patri after the Venite and after each appointed psalm in the International Edition.
- 1662ie: print the long form of the Lord's Prayer at the opening and the short form after the Creed, and title the second and third collects in sequence.
- 1662ie: vendor the missing canticle and Morning Prayer text, fill the proper-collect gaps, and align the offices with the printed book and the other editions.
- 1662ie: name the Sunday on or before the date in the status bar with the book's own Sunday names.
- 1962: keep the Venite fixed to Psalm 95 by removing the day's psalm from its picker.

## Internal

- 1662ie: add vendor checks for the licensed text and record the Litany as surfaced.
- deps: pin the opener plugin to match the Rust crate.

**Full Changelog**: https://github.com/Vittv/bcp/compare/v0.8.2...v0.9.0
