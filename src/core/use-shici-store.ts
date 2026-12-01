import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  backupFilename,
  makeBackup,
  mergeBackup,
  previewBackup,
  type ParsedBackup
} from "./backup";
import {
  deleteCollection as deleteCollectionFromDb,
  getCollectionEntries,
  getCollectionMetas,
  getDictionaryEntries,
  getDictionaryMetas,
  getProgress,
  getSnippets,
  loadSettings,
  replaceCollection,
  restoreDemoData,
  saveDictionary,
  saveProgress,
  saveSettings,
  saveSnippet,
  seedDemoData
} from "./db";
import {
  normalizeDictionaryPack,
  normalizeWordListPack,
  parseDictionaryFile,
  parseWordListFile
} from "./importers";
import {
  normalizeRating,
  recordProgress,
  rescheduleProgress,
  validateReviewIntervals
} from "./review";
import { makeDefaultSettings } from "./defaults";
import type {
  DictionaryMeta,
  LearningSettings,
  ProgressRecord,
  SavedSnippet,
  WordCollection,
  WordCollectionMeta,
  WordEntry
} from "./types";

const BACKUP_META_KEY = "shici-open-backup-meta-v1";

type BackupMeta = {
  lastBackupAt: number;
  progressCount: number;
  snippetCount: number;
};

export type ShiciStore = ReturnType<typeof useShiciStore>;

export function useShiciStore() {
  const [isReady, setIsReady] = useState(false);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [collections, setCollections] = useState<WordCollectionMeta[]>([]);
  const [dictionaries, setDictionaries] = useState<DictionaryMeta[]>([]);
  const [activeCollection, setActiveCollection] =
    useState<WordCollection | null>(null);
  const [progress, setProgress] = useState<Record<string, ProgressRecord>>({});
  const [snippets, setSnippets] = useState<Record<string, SavedSnippet>>({});
  const [settings, setSettings] = useState<LearningSettings>(
    makeDefaultSettings()
  );
  const [backupMeta, setBackupMeta] = useState<BackupMeta | null>(() =>
    readBackupMeta()
  );
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const hydrate = useCallback(async () => {
    setStartupError(null);
    await seedDemoData();
    const [
      collectionMetas,
      dictionaryMetas,
      storedProgress,
      storedSnippets,
      storedSettings
    ] = await Promise.all([
      getCollectionMetas(),
      getDictionaryMetas(),
      getProgress(),
      getSnippets(),
      loadSettings()
    ]);
    setCollections(collectionMetas.sort((a, b) => a.name.localeCompare(b.name)));
    setDictionaries(
      dictionaryMetas.sort((a, b) => a.name.localeCompare(b.name))
    );
    setProgress(toRecord(storedProgress, "wordId"));
    setSnippets(toRecord(storedSnippets, "id"));
    const nextSettings = normalizeSettings(storedSettings, collectionMetas, dictionaryMetas);
    settingsRef.current = nextSettings;
    setSettings(nextSettings);
    await saveSettings(nextSettings);
    const selected =
      collectionMetas.find(
        (item) => item.id === nextSettings.activeCollectionId
      ) ?? collectionMetas[0];
    if (!selected) throw new Error("没有可用的词表。");
    const entries = await getCollectionEntries(selected.id);
    setActiveCollection({ ...selected, entries });
    setIsReady(true);
  }, []);

  useEffect(() => {
    let active = true;
    hydrate().catch((error) => {
      if (!active) return;
      setStartupError(
        error instanceof Error ? error.message : "本地数据库初始化失败"
      );
      setIsReady(true);
    });
    return () => {
      active = false;
    };
  }, [hydrate]);

  const persistSettings = useCallback(
    async (next: LearningSettings) => {
      settingsRef.current = next;
      setSettings(next);
      await saveSettings(next);
    },
    []
  );

  const updateSettings = useCallback(
    async (patch: Partial<LearningSettings>) => {
      const next: LearningSettings = {
        ...settingsRef.current,
        ...patch,
        updatedAt: Date.now()
      };
      if (patch.reviewIntervals) {
        const intervals = validateReviewIntervals(patch.reviewIntervals);
        if (!intervals) {
          throw new Error("复习间隔必须是 1–3650 之间的五个整数。");
        }
        next.reviewIntervals = intervals;
      }
      await persistSettings(next);
    },
    [persistSettings]
  );

  const chooseCollection = useCallback(
    async (collectionId: string) => {
      const meta = collections.find((item) => item.id === collectionId);
      if (!meta) throw new Error("词表不存在。");
      const entries = await getCollectionEntries(collectionId);
      setActiveCollection({ ...meta, entries });
      await updateSettings({ activeCollectionId: collectionId });
    },
    [collections, updateSettings]
  );

  const chooseDictionary = useCallback(
    async (dictionaryId: string | null) => {
      await updateSettings({ activeDictionaryId: dictionaryId });
    },
    [updateSettings]
  );

  const persistProgress = useCallback(async (record: ProgressRecord) => {
    setProgress((current) => ({ ...current, [record.wordId]: record }));
    await saveProgress(record);
  }, []);

  const upsertProgress = useCallback(
    (
      entry: WordEntry,
      answeredCorrectly: boolean | null,
      planValue: number
    ): ProgressRecord => {
      const updated = recordProgress(
        progress[entry.id],
        entry,
        answeredCorrectly,
        planValue,
        settingsRef.current.reviewIntervals
      );
      void persistProgress(updated);
      return updated;
    },
    [persistProgress, progress]
  );

  const changeReviewPlan = useCallback(
    (entry: WordEntry, answeredCorrectly: boolean | null, planValue: number) => {
      const current = progress[entry.id];
      if (!current) return;
      const updated = rescheduleProgress(
        current,
        answeredCorrectly,
        planValue,
        settingsRef.current.reviewIntervals
      );
      void persistProgress(updated);
    },
    [persistProgress, progress]
  );

  const restoreProgress = useCallback(
    (entry: WordEntry, record: ProgressRecord | null) => {
      const now = Date.now();
      const restored: ProgressRecord = record
        ? { ...record, updatedAt: now, deletedAt: null }
        : {
            wordId: entry.id,
            collectionId: entry.collectionId,
            stage: 0,
            correctCount: 0,
            incorrectCount: 0,
            nextReviewAt: now,
            lastReviewedAt: null,
            lastRating: null,
            isWrongWord: false,
            updatedAt: now,
            deletedAt: now
          };
      void persistProgress(restored);
    },
    [persistProgress]
  );

  const saveSavedSnippet = useCallback(async (snippet: SavedSnippet) => {
    setSnippets((current) => ({ ...current, [snippet.id]: snippet }));
    await saveSnippet(snippet);
  }, []);

  const deleteSavedSnippet = useCallback(
    async (snippetId: string) => {
      const existing = snippets[snippetId];
      if (!existing) return;
      const deleted = {
        ...existing,
        updatedAt: Date.now(),
        deletedAt: Date.now()
      };
      setSnippets((current) => ({
        ...current,
        [snippetId]: deleted
      }));
      await saveSnippet(deleted);
    },
    [snippets]
  );

  const importWordList = useCallback(
    async (file: File) => {
      const text = await file.text();
      const pack = parseWordListFile(text, file.name);
      const normalized = normalizeWordListPack(pack);
      await replaceCollection(normalized);
      const metas = await getCollectionMetas();
      setCollections(metas.sort((a, b) => a.name.localeCompare(b.name)));
      const active = await getCollectionEntries(normalized.id);
      setActiveCollection({ ...normalized, entries: active });
      await updateSettings({ activeCollectionId: normalized.id });
      return normalized;
    },
    [updateSettings]
  );

  const importDictionary = useCallback(
    async (file: File) => {
      const text = await file.text();
      const pack = parseDictionaryFile(text, file.name);
      const normalized = normalizeDictionaryPack(pack);
      const meta = await saveDictionary(normalized.input);
      const metas = await getDictionaryMetas();
      setDictionaries(metas.sort((a, b) => a.name.localeCompare(b.name)));
      await updateSettings({ activeDictionaryId: meta.id });
      return meta;
    },
    [updateSettings]
  );

  const removeCollection = useCallback(
    async (collectionId: string) => {
      if (collections.length <= 1) {
        throw new Error("至少保留一个词表。");
      }
      await deleteCollectionFromDb(collectionId);
      const metas = await getCollectionMetas();
      setCollections(metas.sort((a, b) => a.name.localeCompare(b.name)));
      setProgress((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([, record]) => record.collectionId !== collectionId
          )
        )
      );
      setSnippets((current) =>
        Object.fromEntries(
          Object.entries(current).filter(
            ([, snippet]) => snippet.collectionId !== collectionId
          )
        )
      );
      const fallback =
        metas.find(
          (item) => item.id !== settingsRef.current.activeCollectionId
        ) ?? metas[0];
      if (!fallback) return;
      await chooseCollection(fallback.id);
    },
    [chooseCollection, collections.length]
  );

  const restoreBuiltInDemo = useCallback(async () => {
    const ids = await restoreDemoData();
    const metas = await getCollectionMetas();
    setCollections(metas.sort((a, b) => a.name.localeCompare(b.name)));
    const dictionaryMetas = await getDictionaryMetas();
    setDictionaries(
      dictionaryMetas.sort((a, b) => a.name.localeCompare(b.name))
    );
    const entries = await getCollectionEntries(ids.collectionId);
    const selected = metas.find((item) => item.id === ids.collectionId);
    if (selected) setActiveCollection({ ...selected, entries });
    await updateSettings({
      activeCollectionId: ids.collectionId,
      activeDictionaryId: ids.dictionaryId
    });
  }, [updateSettings]);

  const exportBackup = useCallback(async () => {
    const allCollections = await Promise.all(
      collections.map(async (meta) => ({
        ...meta,
        entries: await getCollectionEntries(meta.id)
      }))
    );
    const allDictionaries = await Promise.all(
      dictionaries.map(async (meta) => ({
        meta,
        entries: await getDictionaryEntries(meta.id)
      }))
    );
    const backup = makeBackup(
      allCollections,
      allDictionaries,
      progress,
      snippets,
      settingsRef.current
    );
    const meta = {
      lastBackupAt: Date.now(),
      progressCount: backup.studyProgress.length,
      snippetCount: backup.savedSnippets.length
    };
    setBackupMeta(meta);
    writeBackupMeta(meta);
    return backup;
  }, [collections, dictionaries, progress, snippets]);

  const applyBackup = useCallback(
    async (parsed: ParsedBackup, importSettings: boolean) => {
      const allCollections = await Promise.all(
        collections.map(async (meta) => ({
          ...meta,
          entries: await getCollectionEntries(meta.id)
        }))
      );
      const result = mergeBackup(
        parsed,
        allCollections,
        dictionaries,
        progress,
        snippets,
        settingsRef.current,
        importSettings
      );
      for (const collection of result.collections) {
        if (
          !allCollections.some(
            (existing) =>
              existing.id === collection.id &&
              sameCollectionEntries(existing, collection)
          )
        ) {
          await replaceCollection(collection);
        }
      }
      if (!parsed.isLegacy) {
        for (const item of (parsed.backup as import("./types").OpenBackup)
          .dictionaries) {
          await saveDictionary({
            ...item.meta,
            entries: item.entries
          });
        }
      }
      for (const record of Object.values(result.progress)) {
        await saveProgress(record);
      }
      for (const snippet of Object.values(result.snippets)) {
        await saveSnippet(snippet);
      }
      await saveSettings(result.settings);
      setCollections(
        result.collections
          .map(({ entries: _entries, ...meta }) => meta)
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setDictionaries(
        result.dictionaries.sort((a, b) => a.name.localeCompare(b.name))
      );
      setProgress(result.progress);
      setSnippets(result.snippets);
      settingsRef.current = result.settings;
      setSettings(result.settings);
      const activeMeta =
        result.collections.find(
          (item) => item.id === result.settings.activeCollectionId
        ) ?? result.collections[0];
      if (activeMeta) {
        setActiveCollection(activeMeta);
      }
      return result;
    },
    [collections, dictionaries, progress, snippets]
  );

  const previewBackupImport = useCallback(
    async (parsed: ParsedBackup) => {
      const allCollections = await Promise.all(
        collections.map(async (meta) => ({
          ...meta,
          entries: await getCollectionEntries(meta.id)
        }))
      );
      return previewBackup(
        parsed,
        allCollections,
        dictionaries,
        progress,
        snippets
      );
    },
    [collections, dictionaries, progress, snippets]
  );

  const activeProgress = useMemo(() => {
    if (!activeCollection) return {};
    return Object.fromEntries(
      Object.entries(progress).filter(
        ([, record]) => record.collectionId === activeCollection.id
      )
    );
  }, [activeCollection, progress]);

  const activeSnippets = useMemo(() => {
    if (!activeCollection) return [];
    return Object.values(snippets)
      .filter(
        (item) =>
          item.collectionId === activeCollection.id && !item.deletedAt
      )
      .sort((left, right) => right.updatedAt - left.updatedAt);
  }, [activeCollection, snippets]);

  return {
    isReady,
    startupError,
    collections,
    dictionaries,
    activeCollection,
    progress,
    activeProgress,
    snippets,
    activeSnippets,
    settings,
    backupMeta,
    updateSettings,
    chooseCollection,
    chooseDictionary,
    upsertProgress,
    changeReviewPlan,
    restoreProgress,
    saveSnippet: saveSavedSnippet,
    deleteSnippet: deleteSavedSnippet,
    importWordList,
    importDictionary,
    removeCollection,
    restoreBuiltInDemo,
    exportBackup,
    previewBackupImport,
    applyBackup,
    reload: hydrate
  };
}

function normalizeSettings(
  settings: LearningSettings,
  collections: WordCollectionMeta[],
  dictionaries: DictionaryMeta[]
): LearningSettings {
  const collectionId = collections.some(
    (item) => item.id === settings.activeCollectionId
  )
    ? settings.activeCollectionId
    : (collections[0]?.id ?? "");
  const dictionaryId = dictionaries.some(
    (item) => item.id === settings.activeDictionaryId
  )
    ? settings.activeDictionaryId
    : (dictionaries[0]?.id ?? null);
  return {
    ...makeDefaultSettings(),
    ...settings,
    dailyGoal: Math.max(5, Math.min(200, Number(settings.dailyGoal) || 20)),
    activeCollectionId: collectionId,
    activeDictionaryId: dictionaryId,
    reviewIntervals:
      validateReviewIntervals(settings.reviewIntervals) ??
      makeDefaultSettings().reviewIntervals,
    updatedAt: Number(settings.updatedAt) || 0
  };
}

function toRecord<T extends Record<K, string>, K extends keyof T>(
  items: T[],
  key: K
): Record<string, T> {
  return Object.fromEntries(items.map((item) => [String(item[key]), item]));
}

function sameCollectionEntries(left: WordCollection, right: WordCollection) {
  return (
    left.entryCount === right.entryCount &&
    left.entries.every(
      (entry, index) => entry.id === right.entries[index]?.id
    )
  );
}

function readBackupMeta(): BackupMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BACKUP_META_KEY);
    return raw ? (JSON.parse(raw) as BackupMeta) : null;
  } catch {
    return null;
  }
}

function writeBackupMeta(meta: BackupMeta) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BACKUP_META_KEY, JSON.stringify(meta));
}

export function downloadBackup(backup: ReturnType<typeof makeBackup>) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = backupFilename(backup);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function progressForWord(
  progress: Record<string, ProgressRecord>,
  entry: WordEntry
): ProgressRecord | null {
  const record = progress[entry.id];
  if (!record) return null;
  return {
    ...record,
    lastRating: normalizeRating(record.lastRating)
  };
}

