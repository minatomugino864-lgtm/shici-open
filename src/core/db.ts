import {
  normalizeDictionaryPack,
  normalizeWordListPack
} from "./importers";
import {
  SAMPLE_COLLECTION_ID,
  SAMPLE_DICTIONARY_ID,
  makeDefaultSettings
} from "./defaults";
import type {
  DictionaryEntry,
  DictionaryMeta,
  DictionaryPackInput,
  LearningSettings,
  ProgressRecord,
  SavedSnippet,
  WordCollection,
  WordCollectionMeta,
  WordEntry,
  WordListPack
} from "./types";

const DB_NAME = "shici-open";
const DB_VERSION = 1;
const STORES = {
  settings: "settings",
  collections: "collections",
  entries: "entries",
  dictionaries: "dictionaries",
  dictionaryEntries: "dictionaryEntries",
  progress: "progress",
  snippets: "snippets"
} as const;

let databasePromise: Promise<IDBDatabase> | null = null;

function requestPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed"));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction aborted"));
  });
}

export function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORES.settings)) {
        database.createObjectStore(STORES.settings, { keyPath: "key" });
      }
      if (!database.objectStoreNames.contains(STORES.collections)) {
        database.createObjectStore(STORES.collections, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORES.entries)) {
        const store = database.createObjectStore(STORES.entries, {
          keyPath: "id"
        });
        store.createIndex("collectionId", "collectionId");
      }
      if (!database.objectStoreNames.contains(STORES.dictionaries)) {
        database.createObjectStore(STORES.dictionaries, { keyPath: "id" });
      }
      if (!database.objectStoreNames.contains(STORES.dictionaryEntries)) {
        const store = database.createObjectStore(STORES.dictionaryEntries, {
          keyPath: "id"
        });
        store.createIndex("packId", "packId");
      }
      if (!database.objectStoreNames.contains(STORES.progress)) {
        const store = database.createObjectStore(STORES.progress, {
          keyPath: "wordId"
        });
        store.createIndex("collectionId", "collectionId");
      }
      if (!database.objectStoreNames.contains(STORES.snippets)) {
        const store = database.createObjectStore(STORES.snippets, {
          keyPath: "id"
        });
        store.createIndex("collectionId", "collectionId");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB open failed"));
  });
  return databasePromise;
}

async function getAll<T>(storeName: string): Promise<T[]> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const result = await requestPromise(
    transaction.objectStore(storeName).getAll()
  );
  await transactionDone(transaction);
  return result as T[];
}

async function getOne<T>(
  storeName: string,
  key: IDBValidKey
): Promise<T | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, "readonly");
  const result = await requestPromise(
    transaction.objectStore(storeName).get(key)
  );
  await transactionDone(transaction);
  return result as T | undefined;
}

export async function loadSettings(): Promise<LearningSettings> {
  const stored = await getOne<{ key: string; value: LearningSettings }>(
    STORES.settings,
    "main"
  );
  if (!stored) return makeDefaultSettings();
  return {
    ...makeDefaultSettings(),
    ...stored.value
  };
}

export async function saveSettings(settings: LearningSettings): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORES.settings, "readwrite");
  transaction.objectStore(STORES.settings).put({ key: "main", value: settings });
  await transactionDone(transaction);
}

export async function getCollectionMetas(): Promise<WordCollectionMeta[]> {
  return getAll<WordCollectionMeta>(STORES.collections);
}

export async function getCollectionEntries(
  collectionId: string
): Promise<WordEntry[]> {
  const database = await openDatabase();
  const transaction = database.transaction(STORES.entries, "readonly");
  const result = await requestPromise(
    transaction
      .objectStore(STORES.entries)
      .index("collectionId")
      .getAll(collectionId)
  );
  await transactionDone(transaction);
  return (result as WordEntry[]).sort(
    (left, right) => left.ordinal - right.ordinal
  );
}

export async function saveCollection(
  collection: WordCollection
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(
    [STORES.collections, STORES.entries],
    "readwrite"
  );
  const meta: WordCollectionMeta = {
    id: collection.id,
    name: collection.name,
    description: collection.description,
    language: collection.language,
    createdAt: collection.createdAt,
    license: collection.license,
    source: collection.source,
    entryCount: collection.entryCount
  };
  transaction.objectStore(STORES.collections).put(meta);
  const entryStore = transaction.objectStore(STORES.entries);
  for (const entry of collection.entries) entryStore.put(entry);
  await transactionDone(transaction);
}

export async function replaceCollection(
  collection: WordCollection
): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(
    [STORES.collections, STORES.entries],
    "readwrite"
  );
  const entryStore = transaction.objectStore(STORES.entries);
  const index = entryStore.index("collectionId");
  const keys = await requestPromise(index.getAllKeys(collection.id));
  for (const key of keys) entryStore.delete(key);
  transaction.objectStore(STORES.collections).put({
    id: collection.id,
    name: collection.name,
    description: collection.description,
    language: collection.language,
    createdAt: collection.createdAt,
    license: collection.license,
    source: collection.source,
    entryCount: collection.entryCount
  } satisfies WordCollectionMeta);
  for (const entry of collection.entries) entryStore.put(entry);
  await transactionDone(transaction);
}

export async function deleteCollection(collectionId: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(
    [
      STORES.collections,
      STORES.entries,
      STORES.progress,
      STORES.snippets
    ],
    "readwrite"
  );
  transaction.objectStore(STORES.collections).delete(collectionId);
  await deleteByIndex(
    transaction.objectStore(STORES.entries).index("collectionId"),
    collectionId
  );
  await deleteByIndex(
    transaction.objectStore(STORES.progress).index("collectionId"),
    collectionId
  );
  await deleteByIndex(
    transaction.objectStore(STORES.snippets).index("collectionId"),
    collectionId
  );
  await transactionDone(transaction);
}

async function deleteByIndex(index: IDBIndex, value: IDBValidKey) {
  const keys = await requestPromise(index.getAllKeys(value));
  for (const key of keys) index.objectStore.delete(key);
}

export async function getDictionaryMetas(): Promise<DictionaryMeta[]> {
  return getAll<DictionaryMeta>(STORES.dictionaries);
}

export async function saveDictionary(
  pack: DictionaryPackInput
): Promise<DictionaryMeta> {
  const normalized = normalizeDictionaryPack(pack);
  const meta: DictionaryMeta = {
    ...normalized.input,
    entries: undefined,
    entryCount: normalized.entryCount
  } as unknown as DictionaryMeta;
  delete (meta as { entries?: unknown }).entries;
  const database = await openDatabase();
  const transaction = database.transaction(
    [STORES.dictionaries, STORES.dictionaryEntries],
    "readwrite"
  );
  const entryStore = transaction.objectStore(STORES.dictionaryEntries);
  const index = entryStore.index("packId");
  const oldKeys = await requestPromise(index.getAllKeys(meta.id));
  for (const key of oldKeys) entryStore.delete(key);
  transaction.objectStore(STORES.dictionaries).put(meta);
  for (const entry of normalized.normalizedEntries) {
    const normalizedWord = entry.word
      .normalize("NFKC")
      .trim()
      .toLocaleLowerCase("en-US");
    entryStore.put({
      ...entry,
      id: `${meta.id}:${normalizedWord}`,
      packId: meta.id,
      normalizedWord
    } satisfies DictionaryEntry);
  }
  await transactionDone(transaction);
  return meta;
}

export async function getDictionaryEntries(
  packId: string
): Promise<DictionaryPackInput["entries"]> {
  const database = await openDatabase();
  const transaction = database.transaction(
    STORES.dictionaryEntries,
    "readonly"
  );
  const result = await requestPromise(
    transaction
      .objectStore(STORES.dictionaryEntries)
      .index("packId")
      .getAll(packId)
  );
  await transactionDone(transaction);
  return (result as DictionaryEntry[]).map(
    ({ id: _id, packId: _packId, normalizedWord: _normalizedWord, ...entry }) =>
      entry
  );
}

export async function lookupDictionaryEntry(
  packId: string,
  word: string
): Promise<DictionaryEntry | null> {
  const normalizedWord = word
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/\s+/g, " ");
  const result = await getOne<DictionaryEntry>(
    STORES.dictionaryEntries,
    `${packId}:${normalizedWord}`
  );
  return result ?? null;
}

export async function getProgress(): Promise<ProgressRecord[]> {
  return getAll<ProgressRecord>(STORES.progress);
}

export async function saveProgress(record: ProgressRecord): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORES.progress, "readwrite");
  transaction.objectStore(STORES.progress).put(record);
  await transactionDone(transaction);
}

export async function getSnippets(): Promise<SavedSnippet[]> {
  return getAll<SavedSnippet>(STORES.snippets);
}

export async function saveSnippet(snippet: SavedSnippet): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORES.snippets, "readwrite");
  transaction.objectStore(STORES.snippets).put(snippet);
  await transactionDone(transaction);
}

export async function seedDemoData(
  baseUrl = import.meta.env.BASE_URL
): Promise<void> {
  const collections = await getCollectionMetas();
  if (collections.length > 0) return;
  const [wordlistResponse, dictionaryResponse] = await Promise.all([
    fetch(`${baseUrl}demo/open-starter.wordlist.json`, {
      cache: "no-store"
    }),
    fetch(`${baseUrl}demo/open-starter.dictionary.json`, {
      cache: "no-store"
    })
  ]);
  if (!wordlistResponse.ok || !dictionaryResponse.ok) {
    throw new Error("无法载入内置示例数据。");
  }
  const wordlist = normalizeWordListPack(
    (await wordlistResponse.json()) as WordListPack
  );
  const dictionary = normalizeDictionaryPack(
    (await dictionaryResponse.json()) as DictionaryPackInput
  ).input;
  await saveCollection(wordlist);
  await saveDictionary(dictionary);
  const settings = makeDefaultSettings();
  settings.activeCollectionId = wordlist.id;
  settings.activeDictionaryId = dictionary.id;
  await saveSettings(settings);
}

export async function restoreDemoData(): Promise<{
  collectionId: string;
  dictionaryId: string;
}> {
  const [wordlistResponse, dictionaryResponse] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}demo/open-starter.wordlist.json`, {
      cache: "no-store"
    }),
    fetch(`${import.meta.env.BASE_URL}demo/open-starter.dictionary.json`, {
      cache: "no-store"
    })
  ]);
  if (!wordlistResponse.ok || !dictionaryResponse.ok) {
    throw new Error("示例数据读取失败。");
  }
  const wordlist = normalizeWordListPack(
    (await wordlistResponse.json()) as WordListPack
  );
  const dictionary = normalizeDictionaryPack(
    (await dictionaryResponse.json()) as DictionaryPackInput
  ).input;
  await replaceCollection(wordlist);
  await saveDictionary(dictionary);
  return {
    collectionId: SAMPLE_COLLECTION_ID,
    dictionaryId: SAMPLE_DICTIONARY_ID
  };
}

export { STORES };
