import Foundation
import Testing
@testable import ShiciCore

@Suite("Shici native core")
struct ReviewPlannerTests {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)

    @Test("Default review ladder matches Web and original")
    func defaultReviewLadder() {
        #expect(
            ReviewPlanner.plans(intervals: [30, 14, 7, 3, 1])
                .map { [$0.value.description, $0.intervalDays?.description ?? "nil"] }
                == [
                    ["0", "nil"],
                    ["1", "30"],
                    ["2", "14"],
                    ["3", "7"],
                    ["4", "3"],
                    ["5", "1"]
                ]
        )
    }

    @Test("Queue orders due reviews before fresh words")
    func queueOrder() {
        let entries = ["a", "b", "c"].map {
            WordEntry(
                id: $0,
                word: $0,
                normalizedWord: $0,
                phonetic: "",
                primaryMeaning: "含义\($0)",
                tags: []
            )
        }
        var progress = [
            "a": ProgressRecord(
                wordID: "a",
                nextReviewAt: now.addingTimeInterval(-60),
                lastRating: .reinforce
            )
        ]
        progress["b"] = ProgressRecord(
            wordID: "b",
            nextReviewAt: now.addingTimeInterval(60),
            lastRating: .reinforce
        )
        #expect(
            ReviewPlanner.queue(
                entries: entries,
                progress: progress,
                dailyGoal: 2,
                now: now
            ).map(\.id) == ["a", "c"]
        )
    }

    @Test("Correct and incorrect answers create equivalent intervals")
    func intervalRecording() {
        let entry = WordEntry(
            id: "test:foster",
            word: "foster",
            normalizedWord: "foster",
            phonetic: "",
            primaryMeaning: "培养",
            tags: []
        )
        let correct = ReviewPlanner.record(
            entry: entry,
            current: nil,
            answeredCorrectly: true,
            planValue: 3,
            intervals: [30, 14, 7, 3, 1],
            now: now
        )
        #expect(correct.stage == 3)
        #expect(correct.correctCount == 1)
        #expect(abs(correct.nextReviewAt.timeIntervalSince(now) - 7 * 86_400) < 0.1)
        let incorrect = ReviewPlanner.record(
            entry: entry,
            current: correct,
            answeredCorrectly: false,
            planValue: 5,
            intervals: [30, 14, 7, 3, 1],
            now: now
        )
        #expect(incorrect.incorrectCount == 1)
        #expect(incorrect.lastRating == .incorrect)
        #expect(incorrect.isWrongWord)
    }

    @Test("Stable IDs do not stem derivative words")
    func stableIdentifiers() {
        #expect(
            StableWordID.make(collectionID: "sample", word: " FOSTER ")
                == "sample:foster"
        )
        #expect(
            StableWordID.make(collectionID: "sample", word: "foster")
                != StableWordID.make(collectionID: "sample", word: "fostered")
        )
    }

    @Test("Native backup round-trips")
    func backupRoundTrip() throws {
        let state = PersistedLearningState(
            progress: [
                "sample:foster": ProgressRecord(
                    wordID: "sample:foster",
                    stage: 3,
                    correctCount: 2,
                    nextReviewAt: now
                )
            ],
            savedItems: [
                SavedItem(
                    sourceWordID: "sample:foster",
                    sourceWord: "foster",
                    kind: "example",
                    content: "Small habits foster confidence."
                )
            ]
        )
        let data = try BackupCodec.encode(state)
        let backup = try BackupCodec.decode(data)
        #expect(backup.progress.count == 1)
        #expect(backup.savedItems.count == 1)
    }
}
