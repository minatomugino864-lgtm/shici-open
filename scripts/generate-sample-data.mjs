import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { parse } from "csv-parse/sync";
import {
  ECDICT_SOURCE,
  EXAMPLES,
  PHRASES,
  SAMPLE_WORDS,
  USAGE_NOTES
} from "./sample-spec.mjs";

const args = process.argv.slice(2);
const sourceIndex = args.indexOf("--source");
const sourcePath =
  sourceIndex >= 0
    ? args[sourceIndex + 1]
    : process.env.ECDICT_CSV;

if (!sourcePath || !fs.existsSync(sourcePath)) {
  console.error(
    "Usage: ECDICT_CSV=/path/to/ecdict.csv npm run generate:sample\n" +
      "Download the pinned CSV documented in data/README.md first."
  );
  process.exit(1);
}

const records = parse(fs.readFileSync(sourcePath), {
  columns: true,
  skip_empty_lines: false,
  relax_quotes: true
});
const byWord = new Map(
  records.map((record) => [record.word.trim().toLowerCase(), record])
);

const posMap = {
  n: "noun",
  v: "verb",
  a: "adjective",
  s: "adjective",
  r: "adverb"
};

function cleanTranslation(value) {
  return value
    .split("\\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function makeSenses(record) {
  const lines = record.definition
    .split("\\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4);
  const translations = cleanTranslation(record.translation);
  return lines.map((line) => {
    const match = line.match(/^([nvasr])\.\s*(.*)$/i);
    const marker = match?.[1]?.toLowerCase();
    const english = match?.[2] ?? line;
    const partOfSpeech = posMap[marker] ?? "definition";
    return {
      partOfSpeech,
      definition: english,
      translation: translationFor(partOfSpeech, translations)
    };
  });
}

function translationFor(partOfSpeech, translations) {
  const patterns = {
    noun: /^n\./i,
    verb: /^(v|vt|vi)\./i,
    adjective: /^(a|adj)\./i,
    adverb: /^(ad|adv)\./i
  };
  const pattern = patterns[partOfSpeech];
  if (!pattern) return "";
  return translations.find((translation) => pattern.test(translation)) ?? "";
}

function normalisePhonetic(value) {
  return value
    .replaceAll("ә", "ə")
    .replaceAll("ɒ", "ɒ")
    .trim();
}

function stableEntryId(word) {
  return `open-starter:${word.toLocaleLowerCase("en-US")}`;
}

const entries = [];
const dictionaryEntries = [];
for (const word of SAMPLE_WORDS) {
  const record = byWord.get(word);
  if (!record) {
    throw new Error(`Pinned ECDICT row not found: ${word}`);
  }
  const translations = cleanTranslation(record.translation);
  const primaryTranslation = translations[0] ?? "";
  const example = EXAMPLES[word];
  entries.push({
    id: stableEntryId(word),
    word: record.word,
    phonetic: normalisePhonetic(record.phonetic),
    primaryMeaning: primaryTranslation,
    tags: record.tag ? record.tag.split(/\s+/).filter(Boolean) : []
  });

  dictionaryEntries.push({
    word: record.word,
    phonetic: normalisePhonetic(record.phonetic),
    senses: makeSenses(record).map((sense, index) => ({
      ...sense,
      examples:
        index === 0 && example
          ? [{ english: example.english, chinese: example.chinese }]
          : []
    })),
    translations,
    phrases: (PHRASES[word] ?? []).map(([phrase, meaning]) => ({
      phrase,
      meaning
    })),
    forms: parseForms(record.exchange),
    synonyms: [],
    antonyms: [],
    usageNote: USAGE_NOTES[word] ?? ""
  });
}

function parseForms(exchange) {
  if (!exchange) return [];
  const labels = {
    p: "过去式",
    d: "过去分词",
    i: "现在分词",
    "3": "第三人称单数",
    s: "复数",
    r: "比较级",
    t: "最高级"
  };
  return exchange
    .split("/")
    .map((item) => {
      const [code, ...rest] = item.split(":");
      return rest.length ? `${labels[code] ?? code}: ${rest.join(":")}` : "";
    })
    .filter(Boolean);
}

const generatedAt = "2026-12-01";
const source = {
  ...ECDICT_SOURCE,
  transformation:
    "Selected 40 rows, normalised phonetics, parsed senses, and added original examples, phrases, and usage notes authored for Shici."
};

const wordlist = {
  schemaVersion: 1,
  kind: "shici-wordlist",
  id: "open-starter",
  name: "Open Starter · 理解一个词",
  description:
    "40 个适合体验词典阅读的英文词，含词性、英文释义、中文释义、搭配与原创例句。",
  language: "en",
  createdAt: generatedAt,
  license: "MIT for this compilation and original annotations",
  source,
  entries
};

const dictionary = {
  schemaVersion: 1,
  kind: "shici-dictionary",
  id: "open-starter-dictionary",
  name: "Open Starter Dictionary",
  description:
    "拾词开源版演示词典。英文释义与音标取自固定版本 ECDICT；例句、搭配和用法提示为拾词项目原创。",
  language: "en",
  createdAt: generatedAt,
  license: "MIT for ECDICT-derived data and original annotations",
  source,
  entries: dictionaryEntries
};

const outputDir = path.resolve("public/demo");
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(
  path.join(outputDir, "open-starter.wordlist.json"),
  `${JSON.stringify(wordlist, null, 2)}\n`
);
fs.writeFileSync(
  path.join(outputDir, "open-starter.dictionary.json"),
  `${JSON.stringify(dictionary, null, 2)}\n`
);
fs.writeFileSync(
  path.join(outputDir, "catalog.json"),
  `${JSON.stringify(
    {
      schemaVersion: 1,
      generatedAt,
      wordlist: "open-starter.wordlist.json",
      dictionary: "open-starter.dictionary.json",
      counts: {
        words: entries.length,
        dictionaryEntries: dictionaryEntries.length
      }
    },
    null,
    2
  )}\n`
);

console.log(
  `Generated ${entries.length} wordlist entries and ${dictionaryEntries.length} dictionary entries.`
);
