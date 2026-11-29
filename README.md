<p align="center">
  <img src="assets/icon-rounded.png" width="128" alt="bcp icon: the Canterbury cross on maroon">
</p>

<h1 align="center">bcp</h1>

<p align="center">
  <img src="assets/preview.png" width="820" alt="bcp Daily Office preview">
</p>

<p align="center">
  bcp, a lightweight, offline-capable Daily Office reader for four Book of
  Common Prayer editions (1979, 1662, the 1662 International Edition, and
  1962), which runs in the browser and as a Tauri desktop app.
</p>

<p align="center">
  Free, forever. Liturgical content is public domain or licensed by permission;
  licensed text is clearly marked.
</p>

## Features

- Four prayer book editions, each with its own calendar, lectionary, psalter, and office texts
- Morning and Evening Prayer plus the shorter offices of each edition, with the day's readings from its lectionary
- Psalms and the 30-day psalter, canticles, collects, and KJV/KJVA scripture
- Feasts, fasts, and sanctorale observances with commemorations
- Scripture search, per-lesson progress, and automatic scrolling
- Light and dark themes with a season-aware palette
- No distractions: static build, offline-capable, installable

## Support

bcp is free and always will be. If bcp is useful to you, you can
[support it on Ko-fi](https://ko-fi.com/vittv)!

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for building, testing, and contributing
changes.

## Installation

bcp is a desktop app for macOS, Windows, and Linux, a web app for Android and
iPhone, and an installable web app. Pick your platform below; each option
installs the newest version. Open the [latest release page](https://github.com/Vittv/bcp/releases/latest).

### Desktop

**Linux**

- [Rootless tarball](https://github.com/Vittv/bcp/releases/latest/download/bcp-linux-x86_64.tar.gz). Needs no root or AppImage; requires the system webview.

```sh
curl -LsS https://raw.githubusercontent.com/Vittv/bcp/main/scripts/install-linux.sh | bash
```

Adds the binary to your PATH, registers the app in the desktop menu (including its icon), and cleans up on uninstall.

> The native app renders with the system WebKitGTK. If fonts look wrong, use the Web app (PWA) option instead.

**Debian, Ubuntu, and Fedora:** `.deb` and `.rpm` packages for Debian, Ubuntu,
Fedora, and compatible distros are also on the [release page](https://github.com/Vittv/bcp/releases/latest).

**macOS**

- Universal disk image (Apple Silicon and Intel) from the [release page](https://github.com/Vittv/bcp/releases/latest). Drag the app into Applications.

**Windows**

- NSIS installer (.exe) or MSI from the [release page](https://github.com/Vittv/bcp/releases/latest). Uses the system WebView2, so no separate runtime download is needed.

> The installers aren't code-signed, so Windows SmartScreen will warn on first launch. Click More info, then Run anyway.

### Web app (PWA)

Works on any OS. bcp runs in any modern browser and installs into its own window with its own launcher icon.

1. Open [bcp](https://vittv.github.io/bcp/) in a Chromium-based browser.
2. Click the install icon at the right end of the address bar.
3. Confirm the install prompt.

> Firefox-based browsers can't install web apps; add the [firefoxpwa connector](https://github.com/filips123/PWAsForFirefox) first, then install bcp from the browser's menu.

### Mobile (PWA)

**Android**

1. Open [bcp](https://vittv.github.io/bcp/) in any browser.
2. Tap the Menu, then Install app or Add to Home Screen.

> On some older phones Firefox needs a small home-screen helper app first; it offers to install it when you try to install a web app.

**iPhone and iPad**

1. Open [bcp](https://vittv.github.io/bcp/) in Safari.
2. Tap Share, then Add to Home Screen.

> This works in Safari only. Chrome and Firefox on iOS are WebKit-based, so their Add to Home Screen is a bookmark, not an app.

### Updates

The desktop app checks the release page for a newer version. In Settings, choose Check for Updates to download and install the latest build, then relaunch. New releases appear there automatically.

The web app (Android and iPhone) never needs an update. It always runs the newest version, loading fresh content on every visit, so there is nothing to install.

## License

bcp is free and always will be, with no ads, accounts, or paywall. Most
liturgical content is in the public domain. The 1662 International Edition
text is licensed by permission from IVP Academic and is not covered by the MIT
license that applies to the app code.

Each edition's liturgical content has its own provenance:

- **1979, The Episcopal Church:** the Daily Office Lectionary tables are
  adapted from Reuben Lillie's MIT-licensed
  [daily-office](https://github.com/reubenlillie/daily-office) project,
  corrected locally against the printed Prayer Book; the corrections are listed
  in
  [`src/lib/content/vendor/dol/PROVENANCE.md`](src/lib/content/vendor/dol/PROVENANCE.md).

- **1662, Church of England:** lectionary and psalm tables come from 1669 and
  1770 printings held by the Internet Archive, and office texts from
  public-domain Church of England sources checked against a 1762 Baskerville
  facsimile. Readable online transcriptions served only as cross-checks.
  Details in
  [`src/lib/content/vendor/bcp1662/PROVENANCE.md`](src/lib/content/vendor/bcp1662/PROVENANCE.md).

- **1662, International Edition (IVP):** Daily Office text from *The 1662 Book
  of Common Prayer: International Edition* (IVP Academic, 2021) is copyrighted
  and reproduced by permission for non-commercial use in the free web and
  desktop builds. It is not covered by the MIT license or the public-domain
  status of the historical 1662 text. The appointment tables are the original
  1662 ones. Details in
  [`src/lib/content/vendor/bcp1662ie/PROVENANCE.md`](src/lib/content/vendor/bcp1662ie/PROVENANCE.md).

  From The 1662 Book of Common Prayer: International Edition (IVP Academic,
  2021). All rights to new material and updated language reserved. Churches and
  similar ministries are welcome to reproduce sections for use in bulletins or
  other resources for use in worship services provided they include a credit
  line. Please contact InterVarsity Press to request permission for all other
  uses, including all commercial uses: permissions@ivpress.com.

  Source: [The 1662 Book of Common Prayer: International Edition](https://www.ivpress.com/the-1662-book-of-common-prayer).

- **1962, Anglican Church of Canada:** transcribed from the official
  [Book of Common Prayer (1962)](https://www.anglican.ca/wp-content/uploads/bcp.pdf)
  of the General Synod, which the ACC has confirmed is in the public domain.
  This project is independent and is not endorsed by the Anglican Church of
  Canada. Details in
  [`src/lib/content/vendor/bcp1962/PROVENANCE.md`](src/lib/content/vendor/bcp1962/PROVENANCE.md).

Third-party notices ship with the app in
[`public/licenses/THIRD-PARTY-NOTICES.txt`](public/licenses/THIRD-PARTY-NOTICES.txt).
