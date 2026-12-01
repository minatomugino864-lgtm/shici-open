# Test report

Date: 2026-12-01

## Local environment

- macOS
- Node.js 26.14.0
- npm 11.11.0
- Chromium test browser installed by Playwright
- Swift 6 command-line toolchain (no full Xcode/iOS SDK)

## Automated tests

### Static checks

- `npm run lint` passes with ESLint 10 and TypeScript ESLint.
- `npm run typecheck` passes with strict TypeScript.
- `npm run audit` passes across 118 public-tree files (10.29 MiB), including
  prohibited-binary, private-infrastructure, credential, absolute-path and JSON
  checks.

### Unit and integration

`npm test`

- 29 tests across 5 files;
- review ladder, queue order, immediate progress fields, custom intervals,
  answer generation and multi-POS formatting;
- stable headword IDs, duplicate removal without stemming, CSV parsing;
- HTML sanitization and external resource removal;
- ECDICT provenance and example richness;
- complete `schemaVersion: 2` backup round-trip and legacy `schemaVersion: 1`
  mapping;
- IndexedDB persistence and indexed deletion.

### Browser acceptance

`npm run test:e2e`

- 6 flows × mobile and desktop projects = 12 passing checks;
- answer, immediate local persistence, full reload recovery;
- user word-list import and persistence;
- custom review intervals and persistence;
- complete backup download and restore in a clean browser context;
- manifest, service-worker registration and offline cold load;
- mobile navigation bounds and live search.

### Production build and PWA

- `npm run build` passes for the root path.
- `VITE_BASE_PATH=/shici-open/ npm run build` passes for the GitHub Pages
  project path.
- PWA generation completes with 18 precached entries (4,127.37 KiB).
- `npm run test:pages` serves the production files under the exact
  `/shici-open/` project path, verifies the manifest and service worker, then
  cold-loads the app with the browser network disabled.

### Experimental Swift core

- `npm run test:ios-core` passes `ShiciSelfCheck`: review ladder, review queue,
  correct/incorrect interval plans, stable IDs, backup round-trip and schedule
  updates.
- The Xcode project passes `plutil -lint` and contains no signing team.
- The SwiftUI app was not compiled because this machine has only the Swift
  command-line toolchain, not full Xcode/iOS SDK.

### Manual product checks in this implementation pass

- dictionary-first answer flow;
- bookmarked word/example/phrase/note editor foundation;
- enabled/disabled dictionary behavior;
- local sample import;
- PWA assets generated;
- final mobile and desktop screenshots captured from the generated sample data;
- social preview checked visually and linked in the README.

## Not yet verified

These must not be reported as passing without physical evidence:

- physical iPhone Safari and Home Screen installation;
- iOS airplane-mode cold launch;
- signed native iOS build on a Mac with Xcode;
- Windows/Linux hardware testing;
- Firefox testing;
- iOS VoiceOver and other assistive-technology device testing;
- a real external dictionary converted from MDX/MDD;
- multi-device sync (not included in 0.1.0).

See [MANUAL_ACCEPTANCE.md](./MANUAL_ACCEPTANCE.md).
