# Dictionary providers and format boundaries

## Implemented in 0.1.0

- Structured JSON dictionaries;
- CSV/TSV dictionaries with multi-row senses;
- separately imported word lists in JSON, CSV, TSV or TXT;
- stable provider ID + normalized headword lookup;
- sanitized optional HTML;
- multiple providers with active-provider switching;
- system speech fallback.

The provider boundary is intentionally data-oriented. A future binary reader can
implement the same normalized `DictionaryEntry` shape without changing study UI
or progress storage.

## MDX / MDD

MDX/MDD parsing is **not claimed as a native browser capability in 0.1.0**.
The private application consumed a pre-generated HTML/SQLite pack; that is not a
general MDX parser and its proprietary content cannot be reused.

Before direct support is added, a provider should demonstrate:

- compatible licensing for the parser dependency;
- bounded input and decompression;
- correct UTF-8/UTF-16 key decoding;
- MDD resource resolution without network or path traversal;
- deterministic headword normalization;
- memory limits for large dictionaries;
- representative fixtures with known redistribution rights.

The current recommendation is an offline conversion tool that emits the stable
Shici dictionary JSON. A future CLI can use a maintained MDict parser and:

1. validate the input path and declared license;
2. extract only user-selected articles;
3. convert resource links to explicitly packaged local assets;
4. sanitize HTML;
5. enforce total output size;
6. write provenance and hashes into the JSON metadata.

Until such a tool ships with fixtures and tests, the README and UI should say
“not implemented”, not “experimental support”.

## StarDict

StarDict has three common files (`.ifo`, `.idx`, `.dict`) and optional resources.
It is a plausible next provider because:

- the index format is relatively small;
- random-access lookup is practical;
- many dictionaries have explicit redistribution terms.

It still requires a license and resource policy check per dictionary. The app
should not bundle dictionaries merely because the file format is open.

## Adding a provider

A provider parser must return:

```ts
type DictionaryEntryInput = {
  word: string;
  phonetic?: string;
  senses?: DictionarySense[];
  translations?: string[];
  phrases?: DictionaryPhrase[];
  forms?: string[];
  synonyms?: string[];
  antonyms?: string[];
  usageNote?: string;
  html?: string;
};
```

The application layer currently stores providers as records and does not need to
know the original format.
