export type ReviewRating = "incorrect" | "reinforce" | "mastered";

export type SavedKind = "word" | "phrase" | "example" | "note";

export type WordListEntryInput = {
  id?: string;
  word: string;
  phonetic?: string;
  primaryMeaning: string;
  tags?: string[];
  dictionaryWord?: string;
};

export type WordListPack = {
  schemaVersion: 1;
  kind: "shici-wordlist";
  id: string;
  name: string;
  description?: string;
  language: string;
  createdAt?: string;
  license?: string;
  source?: Record<string, unknown>;
  entries: WordListEntryInput[];
};

export type WordCollectionMeta = {
  id: string;
  name: string;
  description: string;
  language: string;
  createdAt: string;
  license: string;
  source: Record<string, unknown>;
  entryCount: number;
};

export type WordEntry = {
  id: string;
  collectionId: string;
  ordinal: number;
  word: string;
  normalizedWord: string;
  phonetic: string;
  primaryMeaning: string;
  dictionaryWord: string;
  tags: string[];
};

export type WordCollection = WordCollectionMeta & {
  entries: WordEntry[];
};

export type DictionaryExample = {
  english: string;
  chinese: string;
};

export type DictionaryPhrase = {
  phrase: string;
  meaning: string;
};

export type DictionarySense = {
  partOfSpeech: string;
  definition: string;
  translation: string;
  examples: DictionaryExample[];
};

export type DictionaryEntryInput = {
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

export type DictionaryPackInput = {
  schemaVersion: 1;
  kind: "shici-dictionary";
  id: string;
  name: string;
  description?: string;
  language: string;
  createdAt?: string;
  license: string;
  source: Record<string, unknown>;
  entries: DictionaryEntryInput[];
};

export type DictionaryMeta = Omit<DictionaryPackInput, "entries"> & {
  entryCount: number;
};

export type DictionaryEntry = DictionaryEntryInput & {
  id: string;
  packId: string;
  normalizedWord: string;
};

export type DictionaryIndexEntry = {
  id: string;
  packId: string;
  normalizedWord: string;
  word: string;
  phonetic: string;
};

export type ReviewIntervals = [number, number, number, number, number];

export type LearningSettings = {
  dailyGoal: number;
  autoPronounce: boolean;
  activeCollectionId: string;
  activeDictionaryId: string | null;
  reviewIntervals: ReviewIntervals;
  updatedAt: number;
};

export type ProgressRecord = {
  wordId: string;
  collectionId: string;
  stage: number;
  correctCount: number;
  incorrectCount: number;
  nextReviewAt: number;
  lastReviewedAt: number | null;
  lastRating: ReviewRating | null;
  isWrongWord: boolean;
  updatedAt: number;
  deletedAt?: number | null;
};

export type SavedSnippet = {
  id: string;
  collectionId: string;
  sourceWordId: string;
  sourceWord: string;
  kind: SavedKind;
  content: string;
  note: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
};

export type StudyAttempt = {
  attemptId: string;
  entry: WordEntry;
  choices: string[];
  selectedAnswer: string | null;
  reviewPlan: number;
  settled: boolean;
  recorded: boolean;
  wasSkipped: boolean;
  stateBeforeSkip: ProgressRecord | null;
};

export type BackupProgress = {
  wordID: string;
  collectionID?: string;
  stage: number;
  correctCount: number;
  incorrectCount: number;
  nextReviewAt: string;
  lastReviewedAt: string | null;
  lastRatingRaw: ReviewRating | null;
  isWrongWord: boolean;
  updatedAt: string;
};

export type BackupSnippet = {
  id: string;
  collectionID?: string;
  sourceWordID: string;
  sourceWord: string;
  kindRaw: SavedKind;
  content: string;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type OpenBackup = {
  schemaVersion: 2;
  kind: "shici-open-backup";
  exportedAt: string;
  app: {
    name: "拾词 Shici";
    version: string;
    build: "web";
  };
  settings: LearningSettings;
  collections: WordCollection[];
  dictionaries: Array<{
    meta: DictionaryMeta;
    entries: DictionaryEntryInput[];
  }>;
  studyProgress: BackupProgress[];
  savedSnippets: BackupSnippet[];
};

export type LegacyBackup = {
  schemaVersion: 1;
  exportedAt: string;
  app?: Record<string, unknown>;
  settings?: {
    dailyGoal?: number;
    autoPronounce?: boolean;
    studyScope?: string;
  };
  studyProgress: BackupProgress[];
  savedSnippets: BackupSnippet[];
};

export type ParsedBackup = {
  backup: OpenBackup | LegacyBackup;
  isLegacy: boolean;
};

export type ImportPreview = {
  progressInserted: number;
  progressUpdated: number;
  progressSkipped: number;
  snippetsInserted: number;
  snippetsUpdated: number;
  snippetsSkipped: number;
  collectionsAdded: number;
  dictionariesAdded: number;
  warnings: string[];
};

export type ImportResult = {
  collections: WordCollection[];
  dictionaries: DictionaryMeta[];
  progress: Record<string, ProgressRecord>;
  snippets: Record<string, SavedSnippet>;
  settings: LearningSettings;
  preview: ImportPreview;
};
