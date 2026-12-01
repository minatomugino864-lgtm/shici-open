# Changelog

All notable changes are documented here. The project follows semantic versioning.

## [0.1.0] - 2026-12-01

### Added

- Independent open-source Web/PWA based on the original Shici learning model.
- Dictionary-first study flow with rich senses, examples, phrases, forms, and
  usage notes.
- User-controlled six-level review slider with editable five-step intervals.
- Multiple word lists and dictionary packs stored separately in IndexedDB.
- JSON, CSV, TSV, and TXT word-list import.
- JSON, CSV, and TSV dictionary import with HTML sanitization.
- Local progress, favorites, notes, instant persistence, and offline support.
- Complete `schemaVersion: 2` backup/export/merge, plus legacy `schemaVersion: 1`
  learning record import.
- Forty-word ECDICT-derived starter dataset with original annotations.
- Mobile and desktop Playwright acceptance suite.
- Public-tree audit, CI, GitHub Pages deployment, and an experimental iOS shell.

### Known limitations

- No cross-device account sync.
- No direct MDX/MDD browser parser.
- Physical iPhone/Safari and signed native iOS builds remain manual verification.
- Firefox and all Windows/Linux hardware combinations are not exhaustively tested.
