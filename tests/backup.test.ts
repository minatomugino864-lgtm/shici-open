import { describe, expect, it } from "vitest";
import {
  BackupError,
  makeBackup,
  mergeBackup,
  parseBackup,
  previewBackup
} from "../src/core/backup";
import type {
  LearningSettings,
  ProgressRecord,
  SavedSnippet,
  WordCollection
} from "../src/core/types";

const NOW = new Date("2026-12-01T10:00:00.000Z");
const NOW_MS = NOW.getTime();
const SETTINGS: LearningSettings = {
  dailyGoal: 25,
  autoPronounce: true,
  activeCollectionId: "test",
  activeDictionaryId: null,
  reviewIntervals: [30, 14, 7, 3, 1],
  updatedAt: NOW_MS
};
const COLLECTION: WordCollection = {
  id: "test",
  name: "Test",
  description: "",
  language: "en",
  createdAt: NOW.toISOString(),
  license: "MIT",
  source: {},
  entryCount: 1,
  entries: [
    {
      id: "test:abandon",
      collectionId: "test",
      ordinal: 0,
      word: "abandon",
      normalizedWord: "abandon",
      phonetic: "/əˈbændən/",
      primaryMeaning: "放弃",
      dictionaryWord: "abandon",
      tags: []
    }
  ]
};

function progress(updatedAt: number, correctCount = 2): ProgressRecord {
  return {
    wordId: "test:abandon",
    collectionId: "test",
    stage: 3,
    correctCount,
    incorrectCount: 1,
    nextReviewAt: NOW_MS + 7 * 86_400_000,
    lastReviewedAt: NOW_MS,
    lastRating: "reinforce",
    isWrongWord: false,
    updatedAt,
    deletedAt: null
  };
}

function snippet(content = "abandon"): SavedSnippet {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    collectionId: "test",
    sourceWordId: "test:abandon",
    sourceWord: "abandon",
    kind: "word",
    content,
    note: "核心词",
    createdAt: NOW_MS,
    updatedAt: NOW_MS,
    deletedAt: null
  };
}

function backup() {
  return makeBackup(
    [COLLECTION],
    [],
    { "test:abandon": progress(NOW_MS) },
    { [snippet().id]: snippet() },
    SETTINGS,
    "0.1.0",
    NOW
  );
}

describe("open backup format", () => {
  it("round-trips complete collections, dictionaries and learning data", () => {
    const original = backup();
    const parsed = parseBackup(JSON.stringify(original));
    expect(parsed.isLegacy).toBe(false);
    expect(parsed.backup).toEqual(original);
    expect((parsed.backup as typeof original).collections).toHaveLength(1);
    expect((parsed.backup as typeof original).studyProgress).toHaveLength(1);
  });

  it("rejects damaged, oversized and unknown formats", () => {
    expect(() => parseBackup("{broken")).toThrow(BackupError);
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...backup(),
          schemaVersion: 99
        })
      )
    ).toThrow("不支持该备份版本");
    expect(() =>
      parseBackup(
        JSON.stringify({
          ...backup(),
          settings: { ...SETTINGS, dailyGoal: 2 }
        })
      )
    ).toThrow("每日目标");
  });

  it("previews inserted, updated and skipped records", () => {
    const parsed = parseBackup(JSON.stringify(backup()));
    const preview = previewBackup(
      parsed,
      [COLLECTION],
      [],
      { "test:abandon": progress(NOW_MS - 1000) },
      {}
    );
    expect(preview.progressUpdated).toBe(1);
    expect(preview.snippetsInserted).toBe(1);
    expect(preview.collectionsAdded).toBe(0);
  });

  it("merges newer records without deleting existing data", () => {
    const parsed = parseBackup(JSON.stringify(backup()));
    const merged = mergeBackup(
      parsed,
      [COLLECTION],
      [],
      {
        "test:abandon": progress(NOW_MS - 1000),
        "test:other": { ...progress(NOW_MS), wordId: "test:other" }
      },
      {},
      SETTINGS,
      false,
      NOW_MS + 1
    );
    expect(merged.progress["test:abandon"].correctCount).toBe(2);
    expect(merged.progress["test:other"]).toBeDefined();
    expect(merged.progress["test:abandon"].updatedAt).toBe(merged.progress["test:other"].updatedAt);
  });

  it("imports legacy schemaVersion 1 records by stable word identity", () => {
    const legacy = {
      schemaVersion: 1,
      exportedAt: NOW.toISOString(),
      app: { name: "拾词", version: "1.0", build: "web" },
      studyProgress: [
        {
          wordID: "cet6:abandon",
          stage: 3,
          correctCount: 3,
          incorrectCount: 1,
          nextReviewAt: new Date(NOW_MS + 86_400_000).toISOString(),
          lastReviewedAt: NOW.toISOString(),
          lastRatingRaw: "reinforce",
          isWrongWord: false,
          updatedAt: NOW.toISOString()
        }
      ],
      savedSnippets: [
        {
          id: "legacy-note",
          sourceWordID: "cet6:abandon",
          sourceWord: "abandon",
          kindRaw: "note",
          content: "旧版笔记",
          note: "",
          createdAt: NOW.toISOString(),
          updatedAt: NOW.toISOString()
        }
      ],
      settings: { dailyGoal: 40, autoPronounce: false }
    };
    const parsed = parseBackup(JSON.stringify(legacy));
    expect(parsed.isLegacy).toBe(true);
    const merged = mergeBackup(
      parsed,
      [COLLECTION],
      [],
      {},
      {},
      SETTINGS,
      true,
      NOW_MS
    );
    expect(merged.progress["test:abandon"]).toMatchObject({
      correctCount: 3,
      collectionId: "test"
    });
    expect(merged.snippets["legacy-note"]).toMatchObject({
      sourceWordId: "test:abandon",
      content: "旧版笔记"
    });
    expect(merged.settings.dailyGoal).toBe(40);
    expect(merged.settings.autoPronounce).toBe(false);
  });
});
