<!-- release-date: 2026-12-22 -->

## Merry Christmas!

Hello! I hope this changelog finds you well. v0.12.0 is here, we've come a long way! This will likely be the last release until the new year. This release is a big refactor in code, visuals, and functionality, and I believe it's the right direction for this app.

The goal was a cleaner, less intrusive UI, and an office text free of built-in controls and customizations. By moving those choices into a reading rail and table of contents, the office can stay concise and read more like a book than an app.

Thank you to everyone who uses the app, shares feedback, and supports it. It really means a lot. See you in 2027!

## Features

- office: add a reading rail with a tracked outline, section pickers, office controls, and zen mode, so choices live beside the text instead of inside it.
- office: add a printable office view.
- office: polish 1979, 1962, 1662, and 1662 IE offices, including litanies, devotions, family prayers, royal prayers, creed/canticle naming, holy-day titles, and Gloria Patri after each psalm in the Psalms sections.
- reference: make the Canticles page edition-aware and restyle Lectionary, Holy Days, and 30-Day Psalter to match office pages.
- typography: add an all-caps heading option and SVG drop-cap initials.
- shell: add office shortcuts, unify tooltips and hover/motion feedback, and refine chrome and control tones.

## Fixes

- office: fix sticky heading sealing, reading/section spacing, TOC row highlighting, and speaker-column keying.
- office: keep day/office titles and collect labels correct on proper-day, lectionary-override, and Advent cases.
- shell: follow the new day on boot and at midnight.
- print: fix print-page navigation, font scaling, and web modal layering.
- theme: match the mobile theme-color to the chrome palette and correct sidebar edition-picker hover.

## Notes

- The Offices reference page was removed for now. I may repurpose it into something better.
- The lectionary picker is only available from Settings for now, mainly to keep the UI from getting busy.

**Full Changelog**: https://github.com/Vittv/bcp/compare/v0.11.0...v0.12.0
