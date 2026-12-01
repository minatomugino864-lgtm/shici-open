import { lookupDictionaryEntry } from "./db";
import { normalizeSearch } from "./text";
import type {
  DictionaryEntry,
  DictionaryMeta,
  WordEntry
} from "./types";

const dictionaryCache = new Map<string, Promise<DictionaryEntry | null>>();

export function loadDictionaryEntry(
  packId: string | null,
  word: string
): Promise<DictionaryEntry | null> {
  if (!packId) return Promise.resolve(null);
  const key = `${packId}\u0000${word}`;
  const existing = dictionaryCache.get(key);
  if (existing) return existing;
  const promise = lookupDictionaryEntry(packId, word);
  dictionaryCache.set(key, promise);
  return promise;
}

export function clearDictionaryCache() {
  dictionaryCache.clear();
}

export function activeDictionary(
  dictionaries: DictionaryMeta[],
  dictionaryId: string | null
): DictionaryMeta | null {
  if (!dictionaryId) return null;
  return dictionaries.find((item) => item.id === dictionaryId) ?? null;
}

export function searchEntries(
  entries: WordEntry[],
  rawQuery: string,
  limit = 80
): WordEntry[] {
  const query = normalizeSearch(rawQuery);
  if (!query) return [];
  return entries
    .flatMap((entry) => {
      const wordKey = normalizeSearch(entry.word);
      const meaningKey = normalizeSearch(entry.primaryMeaning);
      const phoneticKey = normalizeSearch(entry.phonetic);
      let rank = -1;
      if (wordKey === query) rank = 0;
      else if (wordKey.startsWith(query)) rank = 1;
      else if (wordKey.includes(query)) rank = 2;
      else if (meaningKey.includes(query)) rank = 3;
      else if (phoneticKey.includes(query)) rank = 4;
      if (rank < 0) return [];
      return [
        {
          entry,
          rank,
          lengthDelta: Math.abs(entry.word.length - rawQuery.length)
        }
      ];
    })
    .sort((left, right) => {
      if (left.rank !== right.rank) return left.rank - right.rank;
      if (left.lengthDelta !== right.lengthDelta) {
        return left.lengthDelta - right.lengthDelta;
      }
      return left.entry.word.localeCompare(right.entry.word);
    })
    .slice(0, Math.max(0, limit))
    .map((match) => match.entry);
}

let activeUtterance: SpeechSynthesisUtterance | null = null;

export function speakWord(word: string, language = "en-US"): void {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !word
  ) {
    return;
  }
  window.speechSynthesis.cancel();
  activeUtterance = new SpeechSynthesisUtterance(word);
  activeUtterance.lang = language;
  activeUtterance.rate = 0.44;
  window.speechSynthesis.speak(activeUtterance);
}

export function stopSpeech(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
}
