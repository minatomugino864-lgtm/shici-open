import type {
  ProgressRecord,
  ReviewIntervals,
  ReviewRating,
  WordEntry
} from "./types";

export const DEFAULT_REVIEW_INTERVALS: ReviewIntervals = [30, 14, 7, 3, 1];
export const DISTANT_FUTURE = 8_640_000_000_000_000;

export type ReviewPlan = {
  value: number;
  intervalDays: number | null;
  title: string;
  importanceTitle: string;
};

export function makeReviewPlans(
  intervals: ReviewIntervals
): ReviewPlan[] {
  const importance = ["很低", "较低", "中等", "较高", "最高"];
  return [
    {
      value: 0,
      intervalDays: null,
      title: "不再复习",
      importanceTitle: "已掌握"
    },
    ...intervals.map((days, index) => ({
      value: index + 1,
      intervalDays: days,
      title: days === 1 ? "明天复习" : `${days} 天后复习`,
      importanceTitle: importance[index]
    }))
  ];
}

export function reviewPlan(
  value: number,
  intervals: ReviewIntervals
): ReviewPlan {
  const plans = makeReviewPlans(intervals);
  return plans.find((plan) => plan.value === value) ?? plans[3];
}

export function makeQueue(
  entries: WordEntry[],
  progressByWord: Record<string, ProgressRecord>,
  dailyGoal: number,
  now = Date.now()
): WordEntry[] {
  const due = entries.filter((entry) => {
    const progress = progressByWord[entry.id];
    if (!progress || progress.deletedAt) return false;
    if (progress.lastRating === "mastered") return false;
    return progress.nextReviewAt <= now;
  });
  const fresh = entries.filter((entry) => {
    const progress = progressByWord[entry.id];
    return !progress || Boolean(progress.deletedAt);
  });
  return [...due, ...fresh].slice(0, Math.max(1, dailyGoal));
}

export function recordProgress(
  current: ProgressRecord | undefined,
  entry: WordEntry,
  answeredCorrectly: boolean | null,
  planValue: number,
  intervals: ReviewIntervals,
  now = Date.now()
): ProgressRecord {
  const plan = reviewPlan(planValue, intervals);
  const base: ProgressRecord = current ?? {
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
    deletedAt: null
  };
  const next: ProgressRecord = {
    ...base,
    wordId: entry.id,
    collectionId: entry.collectionId,
    stage: plan.value,
    lastReviewedAt: now,
    updatedAt: now,
    deletedAt: null
  };

  if (answeredCorrectly === true) next.correctCount += 1;
  if (answeredCorrectly === false) next.incorrectCount += 1;

  if (plan.intervalDays === null) {
    next.lastRating = "mastered";
    next.nextReviewAt = DISTANT_FUTURE;
    next.isWrongWord = false;
  } else {
    next.lastRating = answeredCorrectly === false ? "incorrect" : "reinforce";
    next.nextReviewAt = now + plan.intervalDays * 86_400_000;
    next.isWrongWord = answeredCorrectly === false;
  }
  return next;
}

export function rescheduleProgress(
  current: ProgressRecord,
  answeredCorrectly: boolean | null,
  planValue: number,
  intervals: ReviewIntervals,
  now = Date.now()
): ProgressRecord {
  const plan = reviewPlan(planValue, intervals);
  const next: ProgressRecord = {
    ...current,
    stage: plan.value,
    updatedAt: now,
    deletedAt: null
  };
  if (plan.intervalDays === null) {
    next.lastRating = "mastered";
    next.nextReviewAt = DISTANT_FUTURE;
    next.isWrongWord = false;
  } else {
    const reviewedAt = current.lastReviewedAt ?? now;
    next.lastRating = answeredCorrectly === false ? "incorrect" : "reinforce";
    next.nextReviewAt = reviewedAt + plan.intervalDays * 86_400_000;
    next.isWrongWord = answeredCorrectly === false;
  }
  return next;
}

export function makeAnswerChoices(
  entries: WordEntry[],
  target: WordEntry,
  random: () => number = Math.random
): string[] {
  const uniqueMeanings = Array.from(
    new Set(entries.map((entry) => entry.primaryMeaning).filter(Boolean))
  );
  const choices = [target.primaryMeaning];
  const seen = new Set(choices);
  const maximum = Math.min(4, Math.max(1, uniqueMeanings.length));
  while (choices.length < maximum) {
    const candidate =
      uniqueMeanings[Math.floor(random() * uniqueMeanings.length)];
    if (candidate !== target.primaryMeaning && !seen.has(candidate)) {
      seen.add(candidate);
      choices.push(candidate);
    }
  }
  for (let index = choices.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [choices[index], choices[swapIndex]] = [
      choices[swapIndex],
      choices[index]
    ];
  }
  return choices;
}

export function formatAnswerChoice(choice: string): string {
  const pattern =
    /(?:^|[^A-Za-z])((?:abbr|adj|adv|art|aux|conj|interj|int|n|num|prep|pron|v|vi|vt)\.)/g;
  const matches = Array.from(choice.matchAll(pattern));
  if (matches.length <= 1) return choice;
  const markers = matches.map((match) => match[1]);
  if (new Set(markers).size <= 1) return choice;
  const insertionOffsets = matches
    .slice(1)
    .flatMap((match, index) => {
      if (markers[index] === markers[index + 1]) return [];
      const offset =
        (match.index ?? 0) + match[0].length - match[1].length;
      return choice[offset - 1] === "\n" ? [] : [offset];
    })
    .sort((left, right) => right - left);
  let formatted = choice;
  for (const offset of insertionOffsets) {
    formatted = `${formatted.slice(0, offset)}\n${formatted.slice(offset)}`;
  }
  return formatted;
}

export function nextReviewLabel(progress: ProgressRecord): string {
  if (progress.lastRating === "mastered") return "已掌握";
  const remaining = progress.nextReviewAt - Date.now();
  if (remaining <= 0) return "现在可复习";
  const days = Math.ceil(remaining / 86_400_000);
  return days === 1 ? "明天复习" : `${days} 天后复习`;
}

export function normalizeRating(value: string | null): ReviewRating | null {
  return value === "incorrect" || value === "reinforce" || value === "mastered"
    ? value
    : null;
}

export function validateReviewIntervals(
  value: unknown
): ReviewIntervals | null {
  if (!Array.isArray(value) || value.length !== 5) return null;
  const intervals = value.map(Number);
  if (
    intervals.some(
      (days) => !Number.isInteger(days) || days < 1 || days > 3650
    )
  ) {
    return null;
  }
  return intervals as ReviewIntervals;
}
