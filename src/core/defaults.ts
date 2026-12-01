import type { LearningSettings } from "./types";
import { DEFAULT_REVIEW_INTERVALS } from "./review";

export const SAMPLE_COLLECTION_ID = "open-starter";
export const SAMPLE_DICTIONARY_ID = "open-starter-dictionary";

export function makeDefaultSettings(): LearningSettings {
  return {
    dailyGoal: 20,
    autoPronounce: true,
    activeCollectionId: SAMPLE_COLLECTION_ID,
    activeDictionaryId: SAMPLE_DICTIONARY_ID,
    reviewIntervals: [...DEFAULT_REVIEW_INTERVALS],
    updatedAt: 0
  };
}
