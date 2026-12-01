import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  CalendarDays,
  CheckCircle2,
  HardDrive,
  RotateCcw,
  Volume2,
  XCircle
} from "lucide-react";
import {
  formatAnswerChoice,
  makeAnswerChoices,
  makeQueue,
  reviewPlan
} from "../core/review";
import { speakWord, stopSpeech } from "../core/dictionary";
import type { StudyAttempt, WordEntry } from "../core/types";
import type { ShiciStore } from "../core/use-shici-store";
import { DictionaryDetail } from "./DictionaryDetail";

function createAttempt(
  entries: WordEntry[],
  entry: WordEntry
): StudyAttempt {
  return {
    attemptId: crypto.randomUUID(),
    entry,
    choices: makeAnswerChoices(entries, entry),
    selectedAnswer: null,
    reviewPlan: 3,
    settled: false,
    recorded: false,
    wasSkipped: false,
    stateBeforeSkip: null
  };
}

export function StudyView({
  store,
  onToast
}: {
  store: ShiciStore;
  onToast: (message: string) => void;
}) {
  const entries = store.activeCollection!.entries;
  const progress = store.activeProgress;
  const settings = store.settings;
  const [attempts, setAttempts] = useState<StudyAttempt[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [motionDirection, setMotionDirection] = useState<
    "forward" | "backward"
  >("forward");
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const autoPronounceTimerRef = useRef<number | null>(null);
  const attemptsRef = useRef<StudyAttempt[]>([]);
  const currentIndexRef = useRef(0);
  const queuePreview = useMemo(
    () => makeQueue(entries, progress, settings.dailyGoal),
    [entries, progress, settings.dailyGoal]
  );

  const commitAttempts = useCallback((next: StudyAttempt[]) => {
    attemptsRef.current = next;
    setAttempts(next);
  }, []);

  const moveTo = useCallback((index: number) => {
    currentIndexRef.current = index;
    setCurrentIndex(index);
  }, []);

  const startSession = useCallback(() => {
    stopSpeech();
    const queue = makeQueue(entries, progress, settings.dailyGoal);
    commitAttempts(queue.map((entry) => createAttempt(entries, entry)));
    setMotionDirection("forward");
    moveTo(0);
    setCompletedCount(0);
    setHasStarted(true);
  }, [
    commitAttempts,
    entries,
    moveTo,
    progress,
    settings.dailyGoal
  ]);

  useEffect(() => {
    if (!hasStarted) startSession();
  }, [hasStarted, startSession]);

  const currentAttempt = attempts[currentIndex];
  const currentAttemptId = currentAttempt?.attemptId ?? null;
  const isCompletion = hasStarted && currentIndex >= attempts.length;

  useEffect(() => {
    if (autoPronounceTimerRef.current !== null) {
      window.clearTimeout(autoPronounceTimerRef.current);
      autoPronounceTimerRef.current = null;
    }
    if (!settings.autoPronounce || !currentAttemptId) return;
    autoPronounceTimerRef.current = window.setTimeout(() => {
      const attempt = attemptsRef.current.find(
        (item) => item.attemptId === currentAttemptId
      );
      if (attempt) speakWord(attempt.entry.word);
    }, 160);
    return () => {
      if (autoPronounceTimerRef.current !== null) {
        window.clearTimeout(autoPronounceTimerRef.current);
        autoPronounceTimerRef.current = null;
      }
    };
  }, [currentAttemptId, settings.autoPronounce]);

  useEffect(() => {
    if (currentIndex >= attempts.length) stopSpeech();
  }, [attempts.length, currentIndex]);

  function updateAttempt(
    index: number,
    update: (attempt: StudyAttempt) => StudyAttempt
  ) {
    commitAttempts(
      attemptsRef.current.map((attempt, attemptIndex) =>
        attemptIndex === index ? update(attempt) : attempt
      )
    );
  }

  function settleAttempt(index: number): StudyAttempt[] {
    const snapshot = attemptsRef.current;
    const attempt = snapshot[index];
    if (!attempt || attempt.settled) return snapshot;
    const planValue = attempt.selectedAnswer === null ? 0 : attempt.reviewPlan;
    const answeredCorrectly =
      attempt.selectedAnswer === null
        ? null
        : attempt.selectedAnswer === attempt.entry.primaryMeaning;
    const stateBeforeSkip =
      attempt.selectedAnswer === null
        ? (progress[attempt.entry.id] ?? null)
        : null;

    if (!attempt.recorded) {
      store.upsertProgress(attempt.entry, answeredCorrectly, planValue);
    }
    let next = snapshot.map((item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            reviewPlan: planValue,
            settled: true,
            recorded: true,
            wasSkipped: attempt.selectedAnswer === null,
            stateBeforeSkip
          }
        : item
    );
    if (answeredCorrectly === false && planValue !== 0) {
      const hasRemainingRepeat = next
        .slice(index + 1)
        .some(
          (item) =>
            item.entry.id === attempt.entry.id &&
            item.selectedAnswer === null &&
            !item.settled
        );
      if (!hasRemainingRepeat) {
        next = [...next, createAttempt(entries, attempt.entry)];
      }
    }
    commitAttempts(next);
    setCompletedCount((count) => count + 1);
    return next;
  }

  function resetSkippedAttempt(index: number) {
    const attempt = attemptsRef.current[index];
    if (!attempt?.wasSkipped) return;
    store.restoreProgress(attempt.entry, attempt.stateBeforeSkip);
    updateAttempt(index, (item) => ({
      ...item,
      selectedAnswer: null,
      reviewPlan: 3,
      settled: false,
      recorded: false,
      wasSkipped: false,
      stateBeforeSkip: null
    }));
    setCompletedCount((count) => Math.max(0, count - 1));
  }

  function navigateTo(nextIndex: number) {
    const departingIndex = currentIndexRef.current;
    let working = attemptsRef.current;
    if (departingIndex < working.length) {
      working = settleAttempt(departingIndex);
    }
    let boundedIndex = Math.max(0, Math.min(nextIndex, working.length));
    if (boundedIndex === departingIndex) {
      boundedIndex = Math.min(departingIndex + 1, working.length);
    }
    if (
      boundedIndex < attemptsRef.current.length &&
      attemptsRef.current[boundedIndex]?.wasSkipped
    ) {
      resetSkippedAttempt(boundedIndex);
    }
    setMotionDirection(boundedIndex < departingIndex ? "backward" : "forward");
    moveTo(boundedIndex);
  }

  function chooseAnswer(choice: string) {
    const attempt = attemptsRef.current[currentIndexRef.current];
    if (!attempt || attempt.selectedAnswer !== null) return;
    const answeredCorrectly = choice === attempt.entry.primaryMeaning;
    const reviewPlan = answeredCorrectly ? 3 : 5;
    store.upsertProgress(
      attempt.entry,
      answeredCorrectly,
      reviewPlan
    );
    updateAttempt(currentIndexRef.current, (item) => ({
      ...item,
      selectedAnswer: choice,
      reviewPlan,
      recorded: true
    }));
  }

  function updateReviewPlan(nextPlanValue: number) {
    const index = currentIndexRef.current;
    const attempt = attemptsRef.current[index];
    if (!attempt) return;
    const answeredCorrectly =
      attempt.selectedAnswer === null
        ? null
        : attempt.selectedAnswer === attempt.entry.primaryMeaning;
    updateAttempt(index, (item) => ({ ...item, reviewPlan: nextPlanValue }));
    if (!attempt.settled || attempt.selectedAnswer === null) return;
    store.changeReviewPlan(
      attempt.entry,
      answeredCorrectly,
      nextPlanValue
    );
    if (answeredCorrectly !== false) return;
    if (nextPlanValue === 0) {
      commitAttempts(
        attemptsRef.current.filter(
          (item, itemIndex) =>
            itemIndex <= index ||
            item.entry.id !== attempt.entry.id ||
            item.settled ||
            item.selectedAnswer !== null
        )
      );
      return;
    }
    const hasRemainingRepeat = attemptsRef.current
      .slice(index + 1)
      .some(
        (item) =>
          item.entry.id === attempt.entry.id &&
          item.selectedAnswer === null &&
          !item.settled
      );
    if (!hasRemainingRepeat) {
      commitAttempts([
        ...attemptsRef.current,
        createAttempt(entries, attempt.entry)
      ]);
    }
  }

  function onTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchEnd(event: React.TouchEvent) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 64 || Math.abs(deltaX) < Math.abs(deltaY) * 1.4) {
      return;
    }
    if (deltaX < 0) navigateTo(currentIndexRef.current + 1);
    else navigateTo(currentIndexRef.current - 1);
  }

  if (isCompletion || !currentAttempt) {
    return (
      <div className="tab-scroll study-completion">
        <section className="completion-card paper-card">
          <CheckCircle2 size={58} />
          <h1>{queuePreview.length === 0 ? "这一轮没有待学单词" : "本轮学习完成"}</h1>
          <p>
            已完成 {completedCount} 次学习。
            {queuePreview.length === 0
              ? "所有未掌握单词都已安排复习；可以在设置中调整间隔。"
              : "每次作答与复习安排都已保存到这台设备。"}
          </p>
          {queuePreview.length > 0 ? (
            <button
              className="primary-button"
              type="button"
              onClick={startSession}
            >
              <RotateCcw size={17} />
              再来一轮
            </button>
          ) : (
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                const next = Math.min(
                  settings.dailyGoal + 5,
                  200
                );
                void store.updateSettings({ dailyGoal: next });
                onToast(`每日目标已调整为 ${next} 词`);
              }}
            >
              增加每日目标
            </button>
          )}
          {attempts.length > 0 ? (
            <button
              className="text-button"
              type="button"
              onClick={() => moveTo(Math.max(0, attempts.length - 1))}
            >
              返回最后一个单词
            </button>
          ) : null}
        </section>
      </div>
    );
  }

  const hasAnswered = currentAttempt.selectedAnswer !== null;
  const isCorrect =
    currentAttempt.selectedAnswer === currentAttempt.entry.primaryMeaning;
  const visibleChoices = hasAnswered
    ? currentAttempt.choices.filter(
        (choice) =>
          choice === currentAttempt.entry.primaryMeaning ||
          choice === currentAttempt.selectedAnswer
      )
    : currentAttempt.choices;
  const plan = reviewPlan(
    currentAttempt.reviewPlan,
    settings.reviewIntervals
  );
  const progressPercent = Math.min(
    100,
    (completedCount / Math.max(attempts.length, 1)) * 100
  );

  return (
    <div
      className="tab-scroll study-screen"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-label="学习页，左右滑动可切换单词"
    >
      <div
        key={currentAttempt.attemptId}
        className={`study-stack study-page-motion ${motionDirection}`}
      >
        <div className="session-progress">
          <CalendarDays size={14} />
          <div className="progress-track">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
          <strong>
            {completedCount} / {Math.max(attempts.length, 1)}
          </strong>
        </div>

        <section className="question-card paper-card">
          <small className="study-context">
            {store.activeCollection!.name}
          </small>
          <button
            className="study-word"
            type="button"
            onClick={() => speakWord(currentAttempt.entry.word)}
            aria-label={`朗读 ${currentAttempt.entry.word}`}
          >
            <span>{currentAttempt.entry.word}</span>
            <Volume2 size={19} />
          </button>
          <div className="answer-list">
            {visibleChoices.map((choice) => {
              const isTargetChoice =
                choice === currentAttempt.entry.primaryMeaning;
              const isSelected = choice === currentAttempt.selectedAnswer;
              const stateClass = !hasAnswered
                ? ""
                : isTargetChoice
                  ? "correct"
                  : isSelected
                    ? "incorrect"
                    : "muted";
              return (
                <button
                  key={choice}
                  className={`answer-choice ${stateClass}`}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => chooseAnswer(choice)}
                >
                  <span>{formatAnswerChoice(choice)}</span>
                  {hasAnswered && isTargetChoice ? (
                    <CheckCircle2 size={20} />
                  ) : null}
                  {hasAnswered && isSelected && !isTargetChoice ? (
                    <XCircle size={20} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {hasAnswered || currentAttempt.wasSkipped ? (
          <section
            className={`result-card paper-card ${
              currentAttempt.wasSkipped
                ? "mastered"
                : isCorrect
                  ? "correct"
                  : "incorrect"
            }`}
          >
            <div className="result-title">
              {currentAttempt.wasSkipped ? (
                <>
                  <CheckCircle2 size={21} />
                  <span>已标记为已掌握</span>
                </>
              ) : isCorrect ? (
                <>
                  <CheckCircle2 size={21} />
                  <span>回答正确</span>
                </>
              ) : (
                <>
                  <XCircle size={21} />
                  <span>这次没选对</span>
                </>
              )}
            </div>
            {currentAttempt.wasSkipped ? (
              <p className="result-copy">
                离开时没有选择答案，该单词暂不进入后续复习，可在搜索页恢复。
              </p>
            ) : (
              <>
                <div className="review-heading">
                  <div>
                    <small>下一次复习</small>
                    <strong>{plan.title}</strong>
                  </div>
                  <span>重要程度 · {plan.importanceTitle}</span>
                </div>
                <input
                  className="review-slider"
                  type="range"
                  min={0}
                  max={5}
                  step={1}
                  value={currentAttempt.reviewPlan}
                  onChange={(event) =>
                    updateReviewPlan(Number(event.target.value))
                  }
                  aria-label="复习频率"
                  aria-valuetext={`${plan.title}，重要程度${plan.importanceTitle}`}
                />
                <div className="slider-labels">
                  <span>不再复习</span>
                  <span>{settings.reviewIntervals.at(-1)} 天后复习</span>
                </div>
              </>
            )}
          </section>
        ) : null}

        {hasAnswered || currentAttempt.wasSkipped ? (
          <DictionaryDetail
            entry={currentAttempt.entry}
            store={store}
            onSave={store.saveSnippet}
          />
        ) : null}

        {hasAnswered ? (
          <button
            className="primary-button next-word-button"
            type="button"
            onClick={() => navigateTo(currentIndex + 1)}
          >
            {currentIndex + 1 >= attempts.length
              ? "完成本轮"
              : "下一个单词"}
          </button>
        ) : (
          <p className="swipe-hint">
            左右滑动切换单词；离开未作答的单词会按“已掌握”保存。
          </p>
        )}

        <p className="cloud-footnote">
          <HardDrive size={14} />
          学习记录仅保存在此浏览器的本地数据库中
        </p>
      </div>
    </div>
  );
}
