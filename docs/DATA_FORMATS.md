# Data formats

All importers treat input as untrusted. Limits and sanitization are applied
before persistence.

## Word list JSON

```json
{
  "schemaVersion": 1,
  "kind": "shici-wordlist",
  "id": "my-list",
  "name": "My words",
  "description": "Optional description",
  "language": "en",
  "createdAt": "2026-12-01T00:00:00.000Z",
  "license": "Source-owner grant or public license",
  "source": {
    "title": "Optional provenance"
  },
  "entries": [
    {
      "word": "foster",
      "phonetic": "/ˈfɒstə/",
      "primaryMeaning": "培养；促进",
      "tags": ["verb"],
      "dictionaryWord": "foster"
    }
  ]
}
```

Required entry fields: `word` and `primaryMeaning`. Duplicate normalized
headwords are collapsed. A list needs at least two unique words to build answer
choices.

## Word list CSV / TSV

Recognized headers:

| Purpose | Headers |
| --- | --- |
| headword | `word`, `headword`, `term`, `词汇`, `单词`, `词条` |
| basic meaning | `meaning`, `primaryMeaning`, `释义`, `中文释义`, `意思` |
| phonetic | `phonetic`, `ipa`, `pronunciation`, `音标` |
| labels | `tags`, `tag`, `标签`, `分类` |

Without a header, columns 1–3 are treated as word, meaning and phonetic.
Quoted commas and embedded newlines are supported.

Simple `.txt` files use the same delimiter rules; one headword per line is valid.

## Dictionary JSON

```json
{
  "schemaVersion": 1,
  "kind": "shici-dictionary",
  "id": "my-dictionary",
  "name": "My dictionary",
  "description": "Licensed local dictionary",
  "language": "en",
  "license": "Your source grant",
  "source": {
    "title": "Source title",
    "url": "https://example.com/source"
  },
  "entries": [
    {
      "word": "foster",
      "phonetic": "/ˈfɒstə/",
      "senses": [
        {
          "partOfSpeech": "verb",
          "definition": "to encourage the development of something",
          "translation": "培养；促进",
          "examples": [
            {
              "english": "Small habits foster confidence.",
              "chinese": "小习惯培养信心。"
            }
          ]
        }
      ],
      "translations": ["培养；促进"],
      "phrases": [
        { "phrase": "foster growth", "meaning": "促进成长" }
      ],
      "forms": ["过去式: fostered"],
      "synonyms": ["encourage"],
      "antonyms": ["suppress"],
      "usageNote": "Often followed by an abstract noun.",
      "html": "<p>Optional sanitized dictionary HTML.</p>"
    }
  ]
}
```

Only `word` is strictly required. `html` is sanitized and is best reserved for
content that cannot be represented by structured senses.

## Dictionary CSV / TSV

Recognized fields:

| Field | Suggested headers |
| --- | --- |
| headword | `word` |
| part of speech | `partOfSpeech`, `pos` |
| English definition | `definition`, `english` |
| translation | `translation` |
| example | `example`, `sentence` |
| translated example | `exampleTranslation`, `example_cn` |
| phonetic | `phonetic`, `ipa` |

Rows with the same normalized headword are merged into multiple senses.

## Complete backup

Current backup files use `schemaVersion: 2` and `kind: "shici-open-backup"`.
They include:

- settings;
- all word collections and dictionary packs;
- learning progress;
- favorites and notes.

Imports are merged by stable ID. A newer `updatedAt` replaces an older record;
older records are skipped. Existing data is never bulk-deleted by an import.

Legacy `schemaVersion: 1` backups from the original app can map learning records
and snippets to the currently imported word lists by normalized headword. If a
headword is not present, that record cannot be attached and is skipped.
