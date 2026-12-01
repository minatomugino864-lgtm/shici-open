import { beforeAll, describe, expect, it } from "vitest";
import {
  deleteCollection,
  getCollectionEntries,
  getCollectionMetas,
  getDictionaryMetas,
  getProgress,
  getSnippets,
  lookupDictionaryEntry,
  openDatabase,
  saveCollection,
  saveDictionary,
  saveProgress,
  saveSettings,
  saveSnippet
} from "../src/core/db";
import { normalizeDictionaryPack, normalizeWordListPack } from "../src/core/importers";
import type { ProgressRecord, SavedSnippet, WordListPack } from "../src/core/types";

const collectionId = `db-test-${Date.now()}`;
const dictionaryId = `dict-test-${Date.now()}`;

const wordlist: WordListPack = {
  schemaVersion: 1,
  kind: "shici-wordlist",
  id: collectionId,
  name: "DB test",
  language: "en",
  license: "MIT",
  source: {},
  entries: [
    { word: "foster", primaryMeaning: "培养" },
    { word: "fostered", primaryMeaning: "被培养的" }
  ]
};

beforeAll(async () => {
  await openDatabase();
});

describe("IndexedDB local persistence", () => {
  it("persists separate word collections and their entries", async () => {
    const collection = normalizeWordListPack(wordlist);
    await saveCollection(collection);
    const metas = await getCollectionMetas();
    const entries = await getCollectionEntries(collectionId);
    expect(metas.find((item) => item.id === collectionId)?.entryCount).toBe(2);
    expect(entries.map((entry) => entry.word)).toEqual(["foster", "fostered"]);
  });

  it("persists dictionaries and performs exact lookup without external requests", async () => {
    const dictionary = normalizeDictionaryPack({
      schemaVersion: 1,
      kind: "shici-dictionary",
      id: dictionaryId,
      name: "DB dictionary",
      language: "en",
      license: "MIT",
      source: {},
      entries: [{ word: "Foster", definition: "ignored" } as never]
    }).input;
    await saveDictionary(dictionary);
    const metas = await getDictionaryMetas();
    const entry = await lookupDictionaryEntry(dictionaryId, " FOSTER ");
    expect(metas.find((item) => item.id === dictionaryId)?.name).toBe(
      "DB dictionary"
    );
    expect(entry?.word).toBe("Foster");
  });

  it("persists settings, learning progress and snippets", async () => {
    const now = Date.now();
    await saveSettings({
      dailyGoal: 35,
      autoPronounce: false,
      activeCollectionId: collectionId,
      activeDictionaryId: dictionaryId,
      reviewIntervals: [60, 30, 14, 7, 2],
      updatedAt: now
    });
    const progress: ProgressRecord = {
      wordId: `${collectionId}:foster`,
      collectionId,
      stage: 3,
      correctCount: 2,
      incorrectCount: 1,
      nextReviewAt: now + 86_400_000,
      lastReviewedAt: now,
      lastRating: "reinforce",
      isWrongWord: false,
      updatedAt: now,
      deletedAt: null
    };
    const snippet: SavedSnippet = {
      id: `${collectionId}-snippet`,
      collectionId,
      sourceWordId: progress.wordId,
      sourceWord: "foster",
      kind: "example",
      content: "Small habits foster confidence.",
      note: "原创例句",
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    };
    await saveProgress(progress);
    await saveSnippet(snippet);
    expect((await getProgress()).find((item) => item.wordId === progress.wordId))
      .toMatchObject({ correctCount: 2, lastRating: "reinforce" });
    expect((await getSnippets()).find((item) => item.id === snippet.id))
      .toMatchObject({ content: snippet.content });
  });

  it("removes a collection and its indexed records without touching unrelated stores", async () => {
    const collection = normalizeWordListPack(wordlist);
    await saveCollection(collection);
    await deleteCollection(collectionId);
    expect(
      (await getCollectionMetas()).some((item) => item.id === collectionId)
    ).toBe(false);
    expect((await getCollectionEntries(collectionId)).length).toBe(0);
    expect(
      (await getDictionaryMetas()).some((item) => item.id === dictionaryId)
    ).toBe(true);
  });
});
