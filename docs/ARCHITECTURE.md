# Architecture

## Goals

Shici Open is designed for three constraints:

1. normal use must not require the original private cloud;
2. word lists and dictionaries must be replaceable independently;
3. learning data must remain inspectable and exportable.

The 0.1.0 release is a static React PWA. It has no API server, account system,
analytics, remote font host, or private infrastructure dependency.

## Layers

```text
UI components
  ↓
useShiciStore (application state)
  ↓
pure domain modules
  review.ts      queue and scheduling invariants
  importers.ts   validation, normalisation, XSS boundary
  backup.ts      schema validation, preview, merge
  dictionary.ts  provider lookup + system speech
  ↓
IndexedDB repository
```

### Domain rules

`src/core/review.ts` is independent of React and IndexedDB. It owns:

- the queue order: due reviews before new words;
- the default 30 / 14 / 7 / 3 / 1 day ladder;
- custom intervals 1–3650 days;
- mastered state at stage 0;
- wrong-word re-entry and skipped-word restoration.

The test suite compares default behavior with the original SwiftUI/private Web
algorithm at the level of stages, counters, intervals and queue order.

### Word lists vs. dictionaries

A word list defines the study set. A dictionary defines explanatory content.
They are independent:

- `WordEntry` stores `word`, `primaryMeaning`, `phonetic`, tags and stable ID.
- `DictionaryEntry` stores a rich dictionary record keyed by normalized headword.
- The current dictionary does not affect queue membership.
- If a dictionary lacks a word, the word-list definition remains available.

### Stable IDs

Word-entry IDs are deterministic:

```text
<wordlist-id>:<normalized-headword>
```

Normalization uses NFKC, trimming, lowercasing and whitespace collapse. It does
not stem or strip suffixes. Re-importing a word list under the same ID preserves
learning history for matching headwords.

### IndexedDB

Database: `shici-open`, version 1.

| Store | Key | Purpose |
| --- | --- | --- |
| `settings` | `main` | active sources, goal, speech, intervals |
| `collections` | collection ID | word-list metadata |
| `entries` | stable entry ID | word-list entries, indexed by collection |
| `dictionaries` | dictionary ID | provider metadata |
| `dictionaryEntries` | provider + headword | rich records, indexed by provider |
| `progress` | stable entry ID | scheduling/history |
| `snippets` | UUID | favorites and notes |

The repository writes each answer immediately. No “save on exit” step is
required.

## Import security boundary

All imported JSON/CSV/TSV data is untrusted:

1. file text must be ≤ 50 MB;
2. row and entry counts are bounded;
3. JSON shape and scalar types are normalized;
4. HTML passes through DOMPurify;
5. scripts, forms, embedded media, images, event handlers and style/loading
   attributes are removed;
6. links in imported HTML are prevented from navigating away;
7. no ZIP parser is present, eliminating archive traversal in this version.

See [SECURITY.md](../SECURITY.md).

## PWA

Vite PWA generates a Workbox service worker. Built HTML, CSS, JavaScript, fonts,
icons and bundled demo data are precached. Imported user data lives in
IndexedDB, not the service-worker cache.

The app uses:

- `100dvh` and safe-area insets;
- installable standalone manifest;
- touch targets and swipe navigation;
- no remote font/CDN dependency;
- a desktop frame treatment rather than a separate native shell.

## Deliberate exclusions

- No backend or account system in 0.1.0;
- no claim of multi-device sync;
- no direct MDX/MDD browser parser;
- no commercial dictionary redistribution;
- no framework abstraction just to share UI code with iOS;
- no Tauri/Electron wrapper while desktop PWA covers the current need.
