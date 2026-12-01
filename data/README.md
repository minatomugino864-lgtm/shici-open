# Demo data provenance

The default demo bundled with Shici is intentionally small and replaceable.

## Source

- Project: [ECDICT](https://github.com/skywind3000/ECDICT)
- Commit: `39cfb9672c0906b63569e0453c2e6abfb9ab182a`
- CSV: `ecdict.csv`
- CSV SHA-256: `d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc`
- License: MIT
- Licence copy: [`ECDICT-LICENSE.txt`](./ECDICT-LICENSE.txt)

Only 40 rows are included. Phonetics and English definitions are derived from
the pinned ECDICT data. The Chinese example sentences, phrase selections,
usage notes, product copy, and curated word selection were authored for Shici
and are also released under MIT.

No Oxford content, commercial dictionary content, recorded audio, private
CET vocabulary database, or private application data is included.

## Regeneration

Download the pinned CSV and run:

```bash
ECDICT_CSV=/path/to/ecdict.csv npm run generate:sample
```

The generated artifacts are committed so normal builds never need to download
the 63 MB source CSV.
