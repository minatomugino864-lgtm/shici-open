import { describe, expect, it } from "vitest";
import {
  DEFAULT_REVIEW_INTERVALS,
  DISTANT_FUTURE,
  formatAnswerChoice,
  makeAnswerChoices,
  makeQueue,
  makeReviewPlans,
  recordProgress,
  rescheduleProgress
} from "../src/core/review";
import type {
  ProgressRecord,
  ReviewIntervals,
  WordEntry
} from "../src/core/types";

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

function entry(id: string, word = id): WordEntry {
  return {
    id,
    collectionId: "test",
    ordinal: Number(id.replace(/\D/g, "")) || 1,
    word,
    normalizedWord: word,
    phonetic: `/${word}/`,
    primaryMeaning: `释义 ${word}`,
    dictionaryWord: word,
    tags: []
  };
}

function progress(
  wordId: string,
  overrides: Partial<ProgressRecord> = {}
): ProgressRecord {
  return {
    wordId,
    collectionId: "test",
    stage: 3,
    correctCount: 1,
    incorrectCount: 0,
    nextReviewAt: 0,
    lastReviewedAt: 0,
    lastRating: "reinforce",
    isWrongWord: false,
    updatedAt: 0,
    deletedAt: null,
    ...overrides
  };
}

describe("review scheduler equivalence", () => {
  it("matches the original default review ladder exactly", () => {
    expect(
      makeReviewPlans(DEFAULT_REVIEW_INTERVALS).map((plan) => [
        plan.value,
        plan.intervalDays,
        plan.title,
        plan.importanceTitle
      ])
    ).toEqual([
      [0, null, "不再复习", "已掌握"],
      [1, 30, "30 天后复习", "很低"],
      [2, 14, "14 天后复习", "较低"],
      [3, 7, "7 天后复习", "中等"],
      [4, 3, "3 天后复习", "较高"],
      [5, 1, "明天复习", "最高"]
    ]);
  });

  it("queues due reviews before fresh words and obeys the daily goal", () => {
    const entries = [
      entry("w1", "alpha"),
      entry("w2", "beta"),
      entry("w3", "gamma"),
      entry("w4", "delta")
    ];
    const byWord = {
      w1: progress("w1", {
        nextReviewAt: NOW - DAY,
        lastRating: "reinforce"
      }),
      w2: progress("w2", {
        nextReviewAt: NOW + DAY,
        lastRating: "reinforce"
      }),
      w3: progress("w3", {
        nextReviewAt: NOW - DAY,
        lastRating: "mastered"
      })
    };
    expect(makeQueue(entries, byWord, 2, NOW).map((item) => item.id)).toEqual([
      "w1",
      "w4"
    ]);
  });

  it("records a correct answer at stage 3 as seven days", () => {
    const target = entry("w1");
    const result = recordProgress(
      undefined,
      target,
      true,
      3,
      DEFAULT_REVIEW_INTERVALS,
      NOW
    );
    expect(result).toMatchObject({
      wordId: "w1",
      collectionId: "test",
      stage: 3,
      correctCount: 1,
      incorrectCount: 0,
      nextReviewAt: NOW + 7 * DAY,
      lastReviewedAt: NOW,
      lastRating: "reinforce",
      isWrongWord: false,
      updatedAt: NOW,
      deletedAt: null
    });
  });

  it("records an incorrect answer as tomorrow and a wrong word", () => {
    const current = progress("w1", {
      correctCount: 4,
      incorrectCount: 2
    });
    const result = recordProgress(
      current,
      entry("w1"),
      false,
      5,
      DEFAULT_REVIEW_INTERVALS,
      NOW
    );
    expect(result.correctCount).toBe(4);
    expect(result.incorrectCount).toBe(3);
    expect(result.nextReviewAt).toBe(NOW + DAY);
    expect(result.lastRating).toBe("incorrect");
    expect(result.isWrongWord).toBe(true);
  });

  it("uses distant future and clears wrong-word state when mastered", () => {
    const result = recordProgress(
      progress("w1", { incorrectCount: 2, isWrongWord: true }),
      entry("w1"),
      null,
      0,
      DEFAULT_REVIEW_INTERVALS,
      NOW
    );
    expect(result.lastRating).toBe("mastered");
    expect(result.nextReviewAt).toBe(DISTANT_FUTURE);
    expect(result.isWrongWord).toBe(false);
  });

  it("reschedules from the previous reviewed time without changing counts", () => {
    const reviewedAt = NOW;
    const changedAt = NOW + 2 * DAY;
    const current = progress("w1", {
      correctCount: 2,
      incorrectCount: 1,
      lastReviewedAt: reviewedAt,
      nextReviewAt: reviewedAt + 7 * DAY
    });
    const result = rescheduleProgress(
      current,
      false,
      1,
      DEFAULT_REVIEW_INTERVALS,
      changedAt
    );
    expect(result.correctCount).toBe(2);
    expect(result.incorrectCount).toBe(1);
    expect(result.nextReviewAt).toBe(reviewedAt + 30 * DAY);
    expect(result.updatedAt).toBe(changedAt);
    expect(result.lastRating).toBe("incorrect");
  });

  it("honours custom intervals without changing the stage model", () => {
    const custom: ReviewIntervals = [60, 21, 10, 4, 2];
    const result = recordProgress(
      undefined,
      entry("w1"),
      true,
      2,
      custom,
      NOW
    );
    expect(result.stage).toBe(2);
    expect(result.nextReviewAt).toBe(NOW + 21 * DAY);
  });

  it("generates four unique answer choices including the target", () => {
    const entries = Array.from({ length: 20 }, (_, index) =>
      entry(`w${index}`, `word${index}`)
    );
    let seed = 1;
    const random = () => {
      seed = (seed * 16_807) % 2_147_483_647;
      return (seed - 1) / 2_147_483_646;
    };
    for (const target of entries.slice(0, 5)) {
      const choices = makeAnswerChoices(entries, target, random);
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(target.primaryMeaning);
    }
  });

  it("keeps the original multi-POS line-break format", () => {
    expect(formatAnswerChoice("v. 放弃；终止n. 放任，狂热")).toBe(
      "v. 放弃；终止\nn. 放任，狂热"
    );
    expect(formatAnswerChoice("n. 单一词性")).toBe("n. 单一词性");
    expect(formatAnswerChoice("v. 甲vt. 乙")).toBe("v. 甲\nvt. 乙");
  });
});
