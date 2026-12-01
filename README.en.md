<p align="center">
  <img src="./docs/screenshots/hero-banner.png" alt="Shici Open — do not just memorize a translation" />
</p>

<h1 align="center">Shici Open</h1>

<p align="center">
  A dictionary-first, learner-controlled, local-first vocabulary tool.
</p>

<p align="center">
  <a href="https://github.com/minatomugino864-lgtm/shici-open/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/minatomugino864-lgtm/shici-open/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="License" src="https://img.shields.io/badge/license-MIT-0350d1" />
</p>

[中文 README](./README.md) · [Live demo](https://minatomugino864-lgtm.github.io/shici-open/) · [Design system](./docs/DESIGN_SYSTEM.md) · [Data formats](./docs/DATA_FORMATS.md)

> Do not just memorize one translation. Try to understand the word.

## Why Shici

Most vocabulary apps reduce a word to a headword and one translated meaning.
Understanding a word often requires English definitions, several senses,
collocations, examples, grammar notes, and context.

Shici makes the dictionary part of the learning flow. It also gives the learner
explicit control over when a word should return. Bring your own word list and
your own dictionary; learn without creating an account.

This is a new, independent open-source project. It is not the private
deployment, and contains no Oxford content, commercial recordings, private exam
database, personal learning history, or private deployment details.

## Highlights

- **Dictionary-first:** full dictionary content appears after each answer, with
  multi-sense definitions, examples, phrases, forms, usage notes, and notes.
- **User-controlled review:** mastered plus five editable intervals. The default
  ladder remains 30 / 14 / 7 / 3 / 1 days.
- **Bring your own sources:** import independent word lists and dictionaries in
  JSON, CSV, TSV, or simple TXT. Dictionary HTML is sanitized before rendering.
- **Local-first:** no account, no analytics, no backend. IndexedDB stores study
  progress, notes, word lists, and imported dictionaries. Complete JSON backups
  can be exported and merged back.
- **PWA:** installable, offline-capable, safe-area-aware, and usable without the
  original private cloud.

The starter dataset contains 40 words. English definitions and phonetics are
derived from a pinned MIT-licensed ECDICT snapshot. The example sentences,
phrase selection, and usage notes are original to Shici.

## Screenshots

| Study | Dictionary & review |
| --- | --- |
| ![Study](./docs/screenshots/mobile-study.png) | ![Dictionary](./docs/screenshots/mobile-review-slider.png) |

| Settings | Desktop |
| --- | --- |
| ![Settings](./docs/screenshots/mobile-settings.png) | ![Desktop](./docs/screenshots/desktop-study.png) |

## Quick start

Live demo: <https://minatomugino864-lgtm.github.io/shici-open/>

```bash
git clone https://github.com/minatomugino864-lgtm/shici-open.git
cd shici-open
npm ci
npm run dev
```

```bash
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run audit
```

Requires Node.js 22.13 or newer.

## Import formats

A minimal CSV word list:

```csv
word,meaning,phonetic
wander,漫步,/ˈwɒndə/
wayfarer,旅人,/ˈweɪfeərə/
```

Dictionary CSV:

```csv
word,partOfSpeech,definition,translation,example,exampleTranslation,phonetic
wander,verb,to move without a fixed route,漫步,We wandered through the old town.,我们在老城里漫步。,/ˈwɒndə/
```

The JSON formats support rich senses, phrases, forms, synonyms, usage notes, and
sanitized HTML. See [Data formats](./docs/DATA_FORMATS.md) and
[Dictionary formats](./docs/DICTIONARY_FORMATS.md).

## Platform support

| Capability | Status |
| --- | --- |
| Desktop Chromium PWA | Implemented and tested |
| iPhone Safari / Home Screen | Implemented; physical-device acceptance pending |
| Desktop PWA install | Implemented and tested in Chromium |
| Native iOS | Experimental source; requires Xcode and signing |
| Cross-device account sync | Not in 0.1.0 |
| Direct MDX/MDD browser reader | Not implemented |
| Tauri / Electron packages | Not implemented; desktop PWA is the supported path |

## Privacy

Shici Open has no backend and no analytics. Imported resources and learning data
stay in the current browser profile. Clearing site data deletes the local
database, so export JSON backups regularly. See [Privacy](./docs/PRIVACY.md).

## License

Original code, documentation, and visual assets are MIT licensed. The bundled
ECDICT-derived sample remains MIT with its original notice. Fonts remain under
SIL OFL 1.1. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

For contribution and security guidance, see [CONTRIBUTING.md](./CONTRIBUTING.md)
and [SECURITY.md](./SECURITY.md).
