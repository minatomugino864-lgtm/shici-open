import { lookupDictionaryEntry } from "./db";
import type {
  DictionaryEntry,
  DictionaryMeta
} from "./types";

export interface DictionaryProvider {
  readonly id: string;
  readonly name: string;
  readonly language: string;
  readonly license: string;
  lookup(normalizedWord: string): Promise<DictionaryEntry | null>;
}

export class IndexedDbDictionaryProvider implements DictionaryProvider {
  readonly id: string;
  readonly name: string;
  readonly language: string;
  readonly license: string;

  constructor(meta: DictionaryMeta) {
    this.id = meta.id;
    this.name = meta.name;
    this.language = meta.language;
    this.license = meta.license;
  }

  lookup(normalizedWord: string): Promise<DictionaryEntry | null> {
    return lookupDictionaryEntry(this.id, normalizedWord);
  }
}

export function providerFor(meta: DictionaryMeta): DictionaryProvider {
  return new IndexedDbDictionaryProvider(meta);
}
