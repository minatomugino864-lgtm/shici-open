import DOMPurify from "dompurify";
import {
  cleanInlineText,
  normalizeWord,
  safeSlug,
  stableId
} from "./text";
import type {
  DictionaryEntryInput,
  DictionaryPackInput,
  DictionarySense,
  WordCollection,
  WordListPack
} from "./types";
import { validateReviewIntervals } from "./review";

export const MAX_IMPORT_BYTES = 50 * 1024 * 1024;
export const MAX_WORD_ROWS = 200_000;
export const MAX_DICTIONARY_ROWS = 200_000;

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

export function sanitizeDictionaryHtml(value: string): string {
  return DOMPurify.sanitize(value, {
    FORBID_TAGS: [
      "script",
      "style",
      "iframe",
      "object",
      "embed",
      "link",
      "meta",
      "base",
      "form",
      "input",
      "button",
      "textarea",
      "select",
      "option",
      "img",
      "picture",
      "video",
      "audio",
      "source",
      "track",
      "svg",
      "canvas"
    ],
    FORBID_ATTR: ["src", "srcset", "style", "onerror", "onload"],
    KEEP_CONTENT: true
  });
}

export function normalizeWordListPack(
  pack: WordListPack
): WordCollection {
  if (
    !pack ||
    pack.schemaVersion !== 1 ||
    pack.kind !== "shici-wordlist" ||
    !Array.isArray(pack.entries)
  ) {
    throw new ImportError("不是有效的 Shici 词表 JSON。");
  }
  if (pack.entries.length === 0) {
    throw new ImportError("词表没有可导入的词条。");
  }
  if (pack.entries.length > MAX_WORD_ROWS) {
    throw new ImportError(`词表超过 ${MAX_WORD_ROWS.toLocaleString()} 条上限。`);
  }
  const id = cleanInlineText(pack.id, 120) || `import-${Date.now()}`;
  const entries = [];
  const seen = new Set<string>();
  for (const rawEntry of pack.entries) {
    const word = cleanInlineText(rawEntry?.word, 300);
    const normalizedWord = normalizeWord(word);
    if (!normalizedWord || seen.has(normalizedWord)) continue;
    seen.add(normalizedWord);
    const primaryMeaning =
      cleanInlineText(rawEntry.primaryMeaning, 20_000) ||
      "尚未添加释义";
    entries.push({
      id: stableId(id, normalizedWord),
      collectionId: id,
      ordinal: entries.length,
      word,
      normalizedWord,
      phonetic: cleanInlineText(rawEntry.phonetic, 300),
      primaryMeaning,
      dictionaryWord: normalizeWord(rawEntry.dictionaryWord || word),
      tags: Array.isArray(rawEntry.tags)
        ? rawEntry.tags
            .map((tag) => cleanInlineText(tag, 80))
            .filter(Boolean)
            .slice(0, 30)
        : []
    });
  }
  if (entries.length < 2) {
    throw new ImportError("词表至少需要两个不重复的词，才能生成选择题。");
  }
  return {
    id,
    name: cleanInlineText(pack.name, 160) || "未命名词表",
    description: cleanInlineText(pack.description, 1000),
    language: cleanInlineText(pack.language, 40) || "en",
    createdAt: pack.createdAt || new Date().toISOString(),
    license: cleanInlineText(pack.license, 500) || "未声明",
    source:
      pack.source && typeof pack.source === "object" ? pack.source : {},
    entryCount: entries.length,
    entries
  };
}

export function normalizeDictionaryPack(
  pack: DictionaryPackInput
): {
  input: DictionaryPackInput;
  normalizedEntries: DictionaryEntryInput[];
  entryCount: number;
} {
  if (
    !pack ||
    pack.schemaVersion !== 1 ||
    pack.kind !== "shici-dictionary" ||
    !Array.isArray(pack.entries)
  ) {
    throw new ImportError("不是有效的 Shici 词典 JSON。");
  }
  if (pack.entries.length === 0) {
    throw new ImportError("词典没有可导入的词条。");
  }
  if (pack.entries.length > MAX_DICTIONARY_ROWS) {
    throw new ImportError(
      `词典超过 ${MAX_DICTIONARY_ROWS.toLocaleString()} 条上限。`
    );
  }
  const seen = new Set<string>();
  const entries: DictionaryEntryInput[] = [];
  for (const rawEntry of pack.entries) {
    const word = cleanInlineText(rawEntry.word, 300);
    const key = normalizeWord(word);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const senses = Array.isArray(rawEntry.senses)
      ? rawEntry.senses
          .slice(0, 30)
          .map(normalizeSense)
          .filter((sense) => sense.definition || sense.translation)
      : [];
    entries.push({
      word,
      phonetic: cleanInlineText(rawEntry.phonetic, 300),
      senses,
      translations: stringArray(rawEntry.translations, 30, 20_000),
      phrases: Array.isArray(rawEntry.phrases)
        ? rawEntry.phrases
            .slice(0, 80)
            .map((phrase) => ({
              phrase: cleanInlineText(phrase.phrase, 1000),
              meaning: cleanInlineText(phrase.meaning, 3000)
            }))
            .filter((phrase) => phrase.phrase)
        : [],
      forms: stringArray(rawEntry.forms, 40, 500),
      synonyms: stringArray(rawEntry.synonyms, 80, 300),
      antonyms: stringArray(rawEntry.antonyms, 80, 300),
      usageNote: cleanInlineText(rawEntry.usageNote, 20_000),
      html: rawEntry.html
        ? sanitizeDictionaryHtml(cleanInlineText(rawEntry.html, 500_000))
        : ""
    });
  }
  if (entries.length === 0) {
    throw new ImportError("词典中没有有效的非空词条。");
  }
  const input: DictionaryPackInput = {
    schemaVersion: 1,
    kind: "shici-dictionary",
    id: cleanInlineText(pack.id, 120) || `dictionary-${Date.now()}`,
    name: cleanInlineText(pack.name, 160) || "未命名词典",
    description: cleanInlineText(pack.description, 1000),
    language: cleanInlineText(pack.language, 40) || "en",
    createdAt: pack.createdAt || new Date().toISOString(),
    license: cleanInlineText(pack.license, 500) || "未声明",
    source:
      pack.source && typeof pack.source === "object" ? pack.source : {},
    entries
  };
  return {
    input,
    normalizedEntries: entries,
    entryCount: entries.length
  };
}

function normalizeSense(value: Partial<DictionarySense>): DictionarySense {
  return {
    partOfSpeech: cleanInlineText(value?.partOfSpeech, 100),
    definition: cleanInlineText(value?.definition, 20_000),
    translation: cleanInlineText(value?.translation, 20_000),
    examples: Array.isArray(value?.examples)
      ? value.examples
          .slice(0, 30)
          .map((example) => ({
            english: cleanInlineText(example.english, 10_000),
            chinese: cleanInlineText(example.chinese, 10_000)
          }))
          .filter((example) => example.english)
      : []
  };
}

function stringArray(
  value: unknown,
  maximumItems: number,
  maximumLength: number
): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maximumItems)
    .map((item) => cleanInlineText(item, maximumLength))
    .filter(Boolean);
}

export function parseWordListFile(text: string, fileName: string): WordListPack {
  assertImportSize(text);
  if (fileName.toLowerCase().endsWith(".json")) {
    const value = parseJson(text);
    if (isRecord(value) && value.kind === "shici-wordlist") {
      return value as WordListPack;
    }
    if (Array.isArray(value)) {
      return makeWordListPackFromRows(value, fileName);
    }
    throw new ImportError("JSON 词表必须包含 kind: shici-wordlist。");
  }
  const rows = parseDelimited(text);
  return makeWordListPackFromRows(rows, fileName);
}

export function parseDictionaryFile(
  text: string,
  fileName: string
): DictionaryPackInput {
  assertImportSize(text);
  if (fileName.toLowerCase().endsWith(".json")) {
    const value = parseJson(text);
    if (isRecord(value) && value.kind === "shici-dictionary") {
      return value as DictionaryPackInput;
    }
    throw new ImportError("JSON 词典必须包含 kind: shici-dictionary。");
  }
  if (/\.(csv|tsv)$/i.test(fileName)) {
    return makeDictionaryFromRows(parseDelimited(text), fileName);
  }
  throw new ImportError("词典导入目前支持 JSON、CSV 和 TSV。");
}

function assertImportSize(text: string) {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    throw new ImportError(
      `导入文件超过 ${Math.round(MAX_IMPORT_BYTES / 1024 / 1024)} MB 上限。`
    );
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new ImportError("文件不是有效 JSON。");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function makeWordListPackFromRows(
  rows: unknown[],
  fileName: string
): WordListPack {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ImportError("词表文件是空的。");
  }
  const table = normalizeRows(rows);
  const entries = table.rows
    .slice(0, MAX_WORD_ROWS)
    .map((row) => ({
      word: cell(row[table.columns.word]),
      primaryMeaning:
        cell(row[table.columns.meaning]) ||
        cell(row[table.columns.translation]) ||
        "",
      phonetic: cell(row[table.columns.phonetic]),
      tags: cell(row[table.columns.tags])
        ? cell(row[table.columns.tags]).split(/[,\s]+/).filter(Boolean)
        : []
    }))
    .filter((entry) => normalizeWord(entry.word));
  return {
    schemaVersion: 1,
    kind: "shici-wordlist",
    id: safeSlug(fileName.replace(/\.[^.]+$/, "")) || `wordlist-${Date.now()}`,
    name: fileName.replace(/\.[^.]+$/, "").slice(0, 160),
    language: "en",
    createdAt: new Date().toISOString(),
    license: "用户导入，请自行确认内容许可",
    source: { fileName },
    entries
  };
}

function makeDictionaryFromRows(
  rows: unknown[],
  fileName: string
): DictionaryPackInput {
  const table = normalizeRows(rows, true);
  const byWord = new Map<string, DictionaryEntryInput>();
  for (const row of table.rows.slice(0, MAX_DICTIONARY_ROWS)) {
    const word = cleanInlineText(cell(row[table.columns.word]), 300);
    const key = normalizeWord(word);
    if (!key) continue;
    const existing = byWord.get(key) ?? {
      word,
      phonetic: cleanInlineText(cell(row[table.columns.phonetic]), 300),
      senses: [],
      phrases: [],
      forms: [],
      synonyms: [],
      antonyms: [],
      usageNote: ""
    };
    const definition = cleanInlineText(
      cell(row[table.columns.definition]),
      20_000
    );
    const translation = cleanInlineText(
      cell(row[table.columns.translation]),
      20_000
    );
    const exampleEnglish = cleanInlineText(
      cell(row[table.columns.example]),
      10_000
    );
    const exampleChinese = cleanInlineText(
      cell(row[table.columns.exampleTranslation]),
      10_000
    );
    if (definition || translation || exampleEnglish) {
      existing.senses ??= [];
      existing.senses.push({
        partOfSpeech: cleanInlineText(
          cell(row[table.columns.partOfSpeech]),
          100
        ),
        definition,
        translation,
        examples: exampleEnglish
          ? [{ english: exampleEnglish, chinese: exampleChinese }]
          : []
      });
    }
    byWord.set(key, existing);
  }
  return {
    schemaVersion: 1,
    kind: "shici-dictionary",
    id: safeSlug(fileName.replace(/\.[^.]+$/, "")) || `dictionary-${Date.now()}`,
    name: fileName.replace(/\.[^.]+$/, "").slice(0, 160),
    language: "en",
    createdAt: new Date().toISOString(),
    license: "用户导入，请自行确认内容许可",
    source: { fileName },
    entries: Array.from(byWord.values())
  };
}

function normalizeRows(rows: unknown[], dictionary = false) {
  const aliases = {
    word: ["word", "headword", "term", "词汇", "单词", "词条"],
    meaning: ["meaning", "primarymeaning", "释义", "中文释义", "意思"],
    translation: ["translation", "definition_cn", "翻译", "释义", "中文释义"],
    phonetic: ["phonetic", "ipa", "pronunciation", "音标"],
    tags: ["tags", "tag", "标签", "分类"],
    partOfSpeech: ["partofspeech", "pos", "词性"],
    definition: ["definition", "english", "英文释义", "释义"],
    example: ["example", "sentence", "例句"],
    exampleTranslation: [
      "exampletranslation",
      "example_cn",
      "例句翻译",
      "例句中文"
    ]
  };
  const first = Array.isArray(rows[0]) ? rows[0] : [];
  const normalizedHeaders = first.map((cell) =>
    normalizeWord(String(cell)).replace(/[\s_-]/g, "")
  );
  const hasHeader = normalizedHeaders.some((header) =>
    Object.values(aliases).flat().includes(header)
  );
  const columns: Record<string, number> = {};
  for (const [key, candidates] of Object.entries(aliases)) {
    columns[key] = hasHeader
      ? normalizedHeaders.findIndex((header) =>
          candidates.map((item) => normalizeWord(item).replace(/[\s_-]/g, "")).includes(header)
        )
      : -1;
  }
  if (columns.word < 0) columns.word = 0;
  if (columns.meaning < 0) columns.meaning = dictionary ? -1 : 1;
  if (columns.translation < 0) columns.translation = dictionary ? 1 : -1;
  if (columns.phonetic < 0) columns.phonetic = dictionary ? -1 : 2;
  return {
    columns,
    rows: (hasHeader ? rows.slice(1) : rows) as unknown[][]
  };
}

function cell(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function parseDelimited(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }
    if (character === '"') {
      quoted = true;
    } else if (character === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (character === "\n") {
      row.push(field.trimEnd());
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
    } else if (character !== "\r") {
      field += character;
    }
  }
  row.push(field.trimEnd());
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

export function normalizeImportedSettings(
  settings: unknown
): {
  dailyGoal: number;
  autoPronounce: boolean;
  reviewIntervals: ReturnType<typeof validateReviewIntervals>;
} | null {
  if (!settings || typeof settings !== "object") return null;
  const value = settings as Record<string, unknown>;
  const dailyGoal = Number(value.dailyGoal);
  return {
    dailyGoal:
      Number.isInteger(dailyGoal) && dailyGoal >= 5 && dailyGoal <= 200
        ? dailyGoal
        : 20,
    autoPronounce:
      typeof value.autoPronounce === "boolean"
        ? value.autoPronounce
        : true,
    reviewIntervals: validateReviewIntervals(value.reviewIntervals)
  };
}
