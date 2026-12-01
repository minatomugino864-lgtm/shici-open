import { describe, expect, it } from "vitest";
import {
  normalizeDictionaryPack,
  normalizeWordListPack,
  parseDelimited,
  parseDictionaryFile,
  parseWordListFile,
  sanitizeDictionaryHtml
} from "../src/core/importers";
import type { DictionaryPackInput, WordListPack } from "../src/core/types";
import { stableId } from "../src/core/text";

const WORDLIST: WordListPack = {
  schemaVersion: 1,
  kind: "shici-wordlist",
  id: "test-list",
  name: "Test list",
  language: "en",
  license: "MIT",
  source: { test: true },
  entries: [
    { word: " Abandon ", primaryMeaning: "放弃", phonetic: "/əˈbændən/" },
    { word: "abandon", primaryMeaning: "重复", phonetic: "" },
    { word: "Foster", primaryMeaning: "培养", tags: ["verb"] }
  ]
};

function dictionary(): DictionaryPackInput {
  return {
    schemaVersion: 1,
    kind: "shici-dictionary",
    id: "test-dictionary",
    name: "Test dictionary",
    language: "en",
    license: "MIT",
    source: { test: true },
    entries: [
      {
        word: "Foster",
        phonetic: "/ˈfɒstə/",
        senses: [
          {
            partOfSpeech: "verb",
            definition: "to encourage growth",
            translation: "培养",
            examples: [
              {
                english: "Small habits foster confidence.",
                chinese: "小习惯培养信心。"
              }
            ]
          }
        ],
        html: '<p onclick="alert(1)">Safe <img src="https://tracker.invalid/a.png"><script>alert(2)</script></p>'
      }
    ]
  };
}

describe("word list import", () => {
  it("deduplicates case/space variants and creates stable deterministic IDs", () => {
    const collection = normalizeWordListPack(WORDLIST);
    expect(collection.entries).toHaveLength(2);
    expect(collection.entries[0]).toMatchObject({
      id: "test-list:abandon",
      word: "Abandon",
      normalizedWord: "abandon",
      primaryMeaning: "放弃"
    });
    expect(collection.entries[1].id).toBe("test-list:foster");
    expect(stableId("test-list", " FOSTER ")).toBe("test-list:foster");
  });

  it("does not remove derivative words", () => {
    const collection = normalizeWordListPack({
      ...WORDLIST,
      entries: [
        { word: "foster", primaryMeaning: "培养" },
        { word: "fostered", primaryMeaning: "被培养的" },
        { word: "fostering", primaryMeaning: "培养过程" }
      ]
    });
    expect(collection.entries.map((entry) => entry.word)).toEqual([
      "foster",
      "fostered",
      "fostering"
    ]);
  });

  it("parses quoted CSV with embedded commas and newlines", () => {
    const rows = parseDelimited(
      'word,meaning,phonetic\nabandon,"放弃, 抛弃\n遗弃",/əˈbændən/\nfoster,培养,/ˈfɒstə/'
    );
    expect(rows).toEqual([
      ["word", "meaning", "phonetic"],
      ["abandon", "放弃, 抛弃\n遗弃", "/əˈbændən/"],
      ["foster", "培养", "/ˈfɒstə/"]
    ]);
  });

  it("accepts simple text or CSV word lists", () => {
    const pack = parseWordListFile(
      "word,meaning\nabandon,放弃\nfoster,培养",
      "my-words.csv"
    );
    expect(pack.entries).toHaveLength(2);
    expect(pack.id).toBe("my-words");
  });
});

describe("dictionary import security", () => {
  it("sanitises scripts, event handlers and external images", () => {
    const html = sanitizeDictionaryHtml(
      '<p onclick="alert(1)">Safe</p><img src="https://tracker.invalid/a.png"><script>alert(2)</script>'
    );
    expect(html).toContain("Safe");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("onclick");
    expect(html).not.toContain("tracker.invalid");
  });

  it("normalises dictionary entries and strips unsafe HTML", () => {
    const normalized = normalizeDictionaryPack(dictionary());
    expect(normalized.entryCount).toBe(1);
    expect(normalized.normalizedEntries[0].word).toBe("Foster");
    expect(normalized.normalizedEntries[0].html).not.toContain("script");
    expect(normalized.normalizedEntries[0].html).not.toContain("img");
  });

  it("accepts CSV dictionaries", () => {
    const pack = parseDictionaryFile(
      "word,partOfSpeech,definition,translation,example,exampleTranslation\nfoster,verb,to encourage growth,培养,Small habits foster confidence.,小习惯培养信心。",
      "my-dictionary.csv"
    );
    expect(pack.entries).toHaveLength(1);
    expect(pack.entries[0].senses?.[0].examples?.[0].chinese).toBe(
      "小习惯培养信心。"
    );
  });

  it("rejects malformed JSON", () => {
    expect(() => parseDictionaryFile("{bad", "bad.json")).toThrow(
      "文件不是有效 JSON"
    );
  });
});
