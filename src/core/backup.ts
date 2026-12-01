import {
  ImportError,
  MAX_IMPORT_BYTES,
  normalizeDictionaryPack,
  normalizeImportedSettings,
  normalizeWordListPack
} from "./importers";
import { cleanInlineText, normalizeWord } from "./text";
import type {
  BackupProgress,
  BackupSnippet,
  DictionaryMeta,
  DictionaryPackInput,
  ImportPreview,
  ImportResult,
  LearningSettings,
  LegacyBackup,
  OpenBackup,
  ParsedBackup,
  ProgressRecord,
  SavedKind,
  SavedSnippet,
  WordCollection
} from "./types";

export type { ParsedBackup } from "./types";

const VALID_KINDS = new Set<SavedKind>([
  "word",
  "phrase",
  "example",
  "note"
]);

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupError";
  }
}

export function makeBackup(
  collections: WordCollection[],
  dictionaries: Array<{
    meta: DictionaryMeta;
    entries: DictionaryPackInput["entries"];
  }>,
  progress: Record<string, ProgressRecord>,
  snippets: Record<string, SavedSnippet>,
  settings: LearningSettings,
  version = "0.1.0",
  now = new Date()
): OpenBackup {
  return {
    schemaVersion: 2,
    kind: "shici-open-backup",
    exportedAt: now.toISOString(),
    app: {
      name: "拾词 Shici",
      version,
      build: "web"
    },
    settings,
    collections,
    dictionaries,
    studyProgress: Object.values(progress)
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        wordID: item.wordId,
        collectionID: item.collectionId,
        stage: item.stage,
        correctCount: item.correctCount,
        incorrectCount: item.incorrectCount,
        nextReviewAt: new Date(item.nextReviewAt).toISOString(),
        lastReviewedAt: item.lastReviewedAt
          ? new Date(item.lastReviewedAt).toISOString()
          : null,
        lastRatingRaw: item.lastRating,
        isWrongWord: item.isWrongWord,
        updatedAt: new Date(item.updatedAt).toISOString()
      })),
    savedSnippets: Object.values(snippets)
      .filter((item) => !item.deletedAt)
      .map((item) => ({
        id: item.id,
        collectionID: item.collectionId,
        sourceWordID: item.sourceWordId,
        sourceWord: item.sourceWord,
        kindRaw: item.kind,
        content: item.content,
        note: item.note,
        createdAt: new Date(item.createdAt).toISOString(),
        updatedAt: new Date(item.updatedAt).toISOString()
      }))
  };
}

export function backupFilename(backup: OpenBackup): string {
  const date = new Date(backup.exportedAt);
  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
  const time = `${String(date.getHours()).padStart(2, "0")}${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
  return `shici-open-backup-${stamp}-${time}.json`;
}

export function parseBackup(text: string): ParsedBackup {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    throw new BackupError(
      `备份超过 ${Math.round(MAX_IMPORT_BYTES / 1024 / 1024)} MB 上限。`
    );
  }
  if (!text.trim()) throw new BackupError("备份文件是空的。");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new BackupError("文件不是有效 JSON。");
  }
  if (!value || typeof value !== "object") {
    throw new BackupError("备份内容无效。");
  }
  const candidate = value as { schemaVersion?: number } & Record<
    string,
    unknown
  >;
  if (candidate.schemaVersion === 2) {
    validateOpenBackup(value as OpenBackup);
    return { backup: value as OpenBackup, isLegacy: false };
  }
  if (candidate.schemaVersion === 1) {
    validateLegacyBackup(value as LegacyBackup);
    return { backup: value as LegacyBackup, isLegacy: true };
  }
  throw new BackupError("不支持该备份版本。");
}

function validateOpenBackup(backup: OpenBackup) {
  if (
    backup.kind !== "shici-open-backup" ||
    !Array.isArray(backup.collections) ||
    !Array.isArray(backup.dictionaries) ||
    !Array.isArray(backup.studyProgress) ||
    !Array.isArray(backup.savedSnippets) ||
    !backup.settings ||
    Number.isNaN(Date.parse(backup.exportedAt))
  ) {
    throw new BackupError("Shici 备份字段缺失或类型不正确。");
  }
  validateProgressAndSnippets(backup.studyProgress, backup.savedSnippets);
  if (
    !Number.isInteger(backup.settings.dailyGoal) ||
    backup.settings.dailyGoal < 5 ||
    backup.settings.dailyGoal > 200
  ) {
    throw new BackupError("备份的每日目标不在 5–200 范围内。");
  }
}

function validateLegacyBackup(backup: LegacyBackup) {
  if (
    !Array.isArray(backup.studyProgress) ||
    !Array.isArray(backup.savedSnippets) ||
    Number.isNaN(Date.parse(backup.exportedAt))
  ) {
    throw new BackupError("旧版备份字段缺失或类型不正确。");
  }
  validateProgressAndSnippets(backup.studyProgress, backup.savedSnippets);
}

function validateProgressAndSnippets(
  progress: BackupProgress[],
  snippets: BackupSnippet[]
) {
  for (const item of progress) {
    if (
      !item ||
      typeof item.wordID !== "string" ||
      !item.wordID.trim() ||
      !Number.isInteger(item.stage) ||
      item.stage < 0 ||
      item.stage > 5 ||
      !Number.isInteger(item.correctCount) ||
      !Number.isInteger(item.incorrectCount) ||
      item.correctCount < 0 ||
      item.incorrectCount < 0 ||
      Number.isNaN(Date.parse(item.nextReviewAt)) ||
      Number.isNaN(Date.parse(item.updatedAt))
    ) {
      throw new BackupError("备份中存在不可识别的学习记录。");
    }
  }
  for (const item of snippets) {
    if (
      !item ||
      typeof item.id !== "string" ||
      typeof item.sourceWordID !== "string" ||
      !VALID_KINDS.has(item.kindRaw) ||
      typeof item.content !== "string" ||
      typeof item.note !== "string" ||
      Number.isNaN(Date.parse(item.createdAt)) ||
      Number.isNaN(Date.parse(item.updatedAt))
    ) {
      throw new BackupError("备份中存在不可识别的收藏记录。");
    }
  }
}

export function previewBackup(
  parsed: ParsedBackup,
  collections: WordCollection[],
  dictionaries: DictionaryMeta[],
  progress: Record<string, ProgressRecord>,
  snippets: Record<string, SavedSnippet>
): ImportPreview {
  const normalized = prepareBackupCollectionsAndDictionaries(parsed);
  const collectionIds = new Set(collections.map((item) => item.id));
  const dictionaryIds = new Set(dictionaries.map((item) => item.id));
  const mappedProgress = mapBackupProgress(
    parsed,
    normalized.collections,
    collections
  );
  const mappedSnippets = mapBackupSnippets(
    parsed,
    normalized.collections,
    collections
  );
  const progressStats = countChanges(
    Object.fromEntries(mappedProgress.map((item) => [item.wordId, item])),
    progress
  );
  const snippetStats = countChanges(
    Object.fromEntries(mappedSnippets.map((item) => [item.id, item])),
    snippets
  );
  return {
    progressInserted: progressStats.inserted,
    progressUpdated: progressStats.updated,
    progressSkipped: progressStats.skipped,
    snippetsInserted: snippetStats.inserted,
    snippetsUpdated: snippetStats.updated,
    snippetsSkipped: snippetStats.skipped,
    collectionsAdded: normalized.collections.filter(
      (item) => !collectionIds.has(item.id)
    ).length,
    dictionariesAdded: normalized.dictionaries.filter(
      (item) => !dictionaryIds.has(item.meta.id)
    ).length,
    warnings: normalized.warnings
  };
}

function countChanges<T extends { updatedAt: number }>(
  incoming: Record<string, T>,
  current: Record<string, T>
) {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  for (const [key, item] of Object.entries(incoming)) {
    const existing = current[key];
    if (!existing) inserted += 1;
    else if (item.updatedAt > existing.updatedAt) updated += 1;
    else skipped += 1;
  }
  return { inserted, updated, skipped };
}

export function mergeBackup(
  parsed: ParsedBackup,
  currentCollections: WordCollection[],
  currentDictionaries: DictionaryMeta[],
  currentProgress: Record<string, ProgressRecord>,
  currentSnippets: Record<string, SavedSnippet>,
  currentSettings: LearningSettings,
  importSettings: boolean,
  now = Date.now()
): ImportResult {
  const normalized = prepareBackupCollectionsAndDictionaries(parsed);
  const preview = previewBackup(
    parsed,
    currentCollections,
    currentDictionaries,
    currentProgress,
    currentSnippets
  );
  const collections = mergeById(currentCollections, normalized.collections);
  const dictionaries = mergeById(
    currentDictionaries,
    normalized.dictionaries.map((item) => item.meta)
  );
  const progress = { ...currentProgress };
  for (const item of mapBackupProgress(
    parsed,
    normalized.collections,
    collections
  )) {
    if (!progress[item.wordId] || progress[item.wordId].updatedAt < item.updatedAt) {
      progress[item.wordId] = item;
    }
  }
  const snippets = { ...currentSnippets };
  for (const item of mapBackupSnippets(
    parsed,
    normalized.collections,
    collections
  )) {
    if (!snippets[item.id] || snippets[item.id].updatedAt < item.updatedAt) {
      snippets[item.id] = item;
    }
  }

  let settings = currentSettings;
  if (importSettings) {
    const importedOpenSettings = parsed.isLegacy
      ? null
      : (parsed.backup.settings as OpenBackup["settings"]);
    const importedSettings = normalizeImportedSettings(
      parsed.backup.settings
    );
    const activeCollectionId = collections.some(
      (item) => item.id === importedOpenSettings?.activeCollectionId
    )
      ? (importedOpenSettings?.activeCollectionId ?? collections[0].id)
      : currentSettings.activeCollectionId;
    const activeDictionaryId = dictionaries.some(
      (item) => item.id === importedOpenSettings?.activeDictionaryId
    )
      ? (importedOpenSettings?.activeDictionaryId ?? null)
      : currentSettings.activeDictionaryId;
    settings = {
      ...currentSettings,
      dailyGoal: importedSettings?.dailyGoal ?? currentSettings.dailyGoal,
      autoPronounce:
        importedSettings?.autoPronounce ?? currentSettings.autoPronounce,
      reviewIntervals:
        importedSettings?.reviewIntervals ?? currentSettings.reviewIntervals,
      activeCollectionId,
      activeDictionaryId,
      updatedAt: now
    };
  }

  return {
    collections,
    dictionaries,
    progress,
    snippets,
    settings,
    preview
  };
}

function prepareBackupCollectionsAndDictionaries(parsed: ParsedBackup): {
  collections: WordCollection[];
  dictionaries: Array<{
    meta: DictionaryMeta;
    entries: DictionaryPackInput["entries"];
  }>;
  warnings: string[];
} {
  if (parsed.isLegacy) {
    return { collections: [], dictionaries: [], warnings: [] };
  }
  const backup = parsed.backup as OpenBackup;
  const warnings: string[] = [];
  const collections: WordCollection[] = [];
  for (const collection of backup.collections) {
    try {
      const normalized = normalizeWordListPack({
        schemaVersion: 1,
        kind: "shici-wordlist",
        id: collection.id,
        name: collection.name,
        description: collection.description,
        language: collection.language,
        createdAt: collection.createdAt,
        license: collection.license,
        source: collection.source,
        entries: collection.entries
      });
      collections.push(normalized);
    } catch {
      warnings.push(`跳过无法识别的词表：${cleanInlineText(collection.name, 80)}`);
    }
  }
  const dictionaries: Array<{
    meta: DictionaryMeta;
    entries: DictionaryPackInput["entries"];
  }> = [];
  for (const item of backup.dictionaries) {
    try {
      const normalized = normalizeDictionaryPack({
        ...item.meta,
        schemaVersion: 1,
        kind: "shici-dictionary",
        entries: item.entries
      });
      dictionaries.push({
        meta: {
          ...normalized.input,
          entryCount: normalized.entryCount
        },
        entries: normalized.normalizedEntries
      });
    } catch {
      warnings.push(
        `跳过无法识别的词典：${cleanInlineText(item.meta.name, 80)}`
      );
    }
  }
  return { collections, dictionaries, warnings };
}

function mapBackupProgress(
  parsed: ParsedBackup,
  importedCollections: WordCollection[],
  availableCollections: WordCollection[]
): ProgressRecord[] {
  const allCollections = mergeById(availableCollections, importedCollections);
  const result: ProgressRecord[] = [];
  for (const item of parsed.backup.studyProgress) {
    const mapped = mapProgressRecord(item, allCollections);
    if (mapped) result.push(mapped);
  }
  return result;
}

function mapProgressRecord(
  item: BackupProgress,
  collections: WordCollection[]
): ProgressRecord | null {
  let wordId = item.wordID;
  let entry = collections
    .flatMap((collection) => collection.entries)
    .find((candidate) => candidate.id === wordId);
  if (!entry) {
    const legacyWord = normalizeWord(wordId.split(":").at(-1) ?? "");
    entry = collections
      .flatMap((collection) => collection.entries)
      .find((candidate) => candidate.normalizedWord === legacyWord);
  }
  if (!entry) return null;
  wordId = entry.id;
  return {
    wordId,
    collectionId: entry.collectionId,
    stage: item.stage,
    correctCount: item.correctCount,
    incorrectCount: item.incorrectCount,
    nextReviewAt: Date.parse(item.nextReviewAt),
    lastReviewedAt: item.lastReviewedAt
      ? Date.parse(item.lastReviewedAt)
      : null,
    lastRating: item.lastRatingRaw,
    isWrongWord: item.isWrongWord,
    updatedAt: Date.parse(item.updatedAt),
    deletedAt: null
  };
}

function mapBackupSnippets(
  parsed: ParsedBackup,
  importedCollections: WordCollection[],
  availableCollections: WordCollection[]
): SavedSnippet[] {
  const allEntries = mergeById(
    availableCollections,
    importedCollections
  ).flatMap((collection) => collection.entries);
  return parsed.backup.savedSnippets.flatMap((item) => {
    const entry =
      allEntries.find((candidate) => candidate.id === item.sourceWordID) ??
      allEntries.find(
        (candidate) =>
          candidate.normalizedWord === normalizeWord(item.sourceWord)
      );
    if (!entry) return [];
    return [
      {
        id: item.id,
        collectionId: entry.collectionId,
        sourceWordId: entry.id,
        sourceWord: cleanInlineText(item.sourceWord, 300) || entry.word,
        kind: item.kindRaw,
        content: cleanInlineText(item.content, 50_000),
        note: cleanInlineText(item.note, 50_000),
        createdAt: Date.parse(item.createdAt),
        updatedAt: Date.parse(item.updatedAt),
        deletedAt: null
      }
    ];
  });
}

function mergeById<T extends { id: string }>(
  current: T[],
  incoming: T[]
): T[] {
  const map = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) map.set(item.id, item);
  return Array.from(map.values());
}

export { ImportError };
