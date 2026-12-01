import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { DictionaryPackInput, WordListPack } from "../src/core/types";

const wordlistUrl = path.resolve(
  "public/demo/open-starter.wordlist.json"
);
const dictionaryUrl = path.resolve(
  "public/demo/open-starter.dictionary.json"
);
const licenseUrl = path.resolve("data/ECDICT-LICENSE.txt");

async function json<T>(url: string | URL): Promise<T> {
  return JSON.parse(await readFile(url, "utf8")) as T;
}

describe("bundled example data", () => {
  it("ships 40 words with traceable MIT source metadata", async () => {
    const wordlist = await json<WordListPack>(wordlistUrl);
    const dictionary = await json<DictionaryPackInput>(dictionaryUrl);
    expect(wordlist.entries).toHaveLength(40);
    expect(dictionary.entries).toHaveLength(40);
    expect(new Set(wordlist.entries.map((entry) => entry.word)).size).toBe(40);
    expect(wordlist.source).toMatchObject({
      name: "ECDICT",
      commit: "39cfb9672c0906b63569e0453c2e6abfb9ab182a",
      license: "MIT"
    });
    expect(dictionary.license).toContain("MIT");
  });

  it("contains dictionary-first senses, examples, phrases and usage notes", async () => {
    const dictionary = await json<DictionaryPackInput>(dictionaryUrl);
    const withExamples = dictionary.entries.filter((entry) =>
      entry.senses?.some((sense) => sense.examples.length)
    );
    const withPhrases = dictionary.entries.filter(
      (entry) => entry.phrases?.length
    );
    const withUsage = dictionary.entries.filter(
      (entry) => entry.usageNote
    );
    expect(withExamples.length).toBeGreaterThanOrEqual(25);
    expect(withPhrases.length).toBeGreaterThanOrEqual(20);
    expect(withUsage.length).toBeGreaterThanOrEqual(8);
  });

  it("includes the pinned ECDICT MIT licence unchanged", async () => {
    const license = await readFile(licenseUrl);
    expect(createHash("sha256").update(license).digest("hex")).toBe(
      "f8552dd246f61a4e064569eae6194a01c6b3d63b03bf27c6ca863593c549ed0f"
    );
  });
});
