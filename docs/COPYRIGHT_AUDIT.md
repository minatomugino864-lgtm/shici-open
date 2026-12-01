# Copyright and privacy audit

Date: 2026-12-01

## Public-source decision

The public repository is a new project with a new Git history. It was informed
by the original project but does not copy the private repository's history,
authentication, cloud configuration, SQLite database, Oxford fragments,
commercial audio, or private docs.

## Material classification

| Material | Decision | Basis |
| --- | --- | --- |
| Original learning rules and interaction logic | Published under MIT | Project-owned code |
| Original Shici visual language and icon | Published under MIT | Project-owned asset |
| ZCOOL KuaiLe | Include | SIL OFL 1.1 |
| Mali | Include | SIL OFL 1.1 |
| 40-word ECDICT sample | Include | ECDICT pinned data is MIT |
| Original example sentences and notes | Include | Written for this project |
| Oxford/private dictionary HTML | Exclude | No public redistribution grant verified |
| Private audio shards | Exclude | No public redistribution grant verified |
| Private 5,523-word CET6 database | Exclude | Provenance/redistribution not fully verified |
| Private screenshots | Exclude | May expose personal data/resources |
| Private Cloudflare/Sites configuration | Exclude | Sensitive infrastructure |
| Private learning records | Exclude | Personal data |

## Checks before release

- `npm run audit` scans source text for private deployment hosts, credentials
  and absolute user paths.
- Binary dictionary shards, SQLite files, MP3/M4A files and Oxford frontend files
  are prohibited by path and extension checks.
- Sample JSON is parsed and validated.
- All dependencies with distributed code are reviewed in
  `THIRD_PARTY_NOTICES.md`.
- New Git history contains no imported private commits.
- Screenshots use only the bundled fictional sample data.

## Limitations

This is an engineering audit, not a legal opinion. Contributors adding a
dictionary, word list, audio file, font, or illustration must document a
redistribution basis. When provenance is uncertain, the material stays out of
the repository.
