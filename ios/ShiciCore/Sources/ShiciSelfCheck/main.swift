import Foundation
import ShiciCore

@main
struct ShiciSelfCheck {
    static func main() throws {
        let now = Date(timeIntervalSince1970: 1_800_000_000)
        let plans = ReviewPlanner.plans(intervals: [30, 14, 7, 3, 1])
        precondition(plans.count == 6)
        precondition(plans[3].intervalDays == 7)

        let entry = WordEntry(
            id: "sample:foster",
            word: "foster",
            normalizedWord: "foster",
            phonetic: "/ˈfɒstə/",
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
        precondition(correct.stage == 3)
        precondition(correct.correctCount == 1)
        precondition(
            abs(correct.nextReviewAt.timeIntervalSince(now) - 7 * 86_400) < 0.1
        )

        let incorrect = ReviewPlanner.record(
            entry: entry,
            current: correct,
            answeredCorrectly: false,
            planValue: 5,
            intervals: [30, 14, 7, 3, 1],
            now: now
        )
        precondition(incorrect.incorrectCount == 1)
        precondition(incorrect.lastRating == .incorrect)
        precondition(incorrect.isWrongWord)

        let rescheduled = ReviewPlanner.reschedule(
            entry: entry,
            current: correct,
            answeredCorrectly: true,
            planValue: 1,
            intervals: [30, 14, 7, 3, 1],
            now: now
        )
        precondition(rescheduled.correctCount == correct.correctCount)
        precondition(rescheduled.nextReviewAt == now.addingTimeInterval(30 * 86_400))

        let ids = ["foster", "fostered"].map {
            StableWordID.make(collectionID: "sample", word: " \($0.uppercased()) ")
        }
        precondition(ids[0] == "sample:foster")
        precondition(ids[0] != ids[1])

        let queue = ReviewPlanner.queue(
            entries: [entry],
            progress: [entry.id: incorrect],
            dailyGoal: 20,
            now: now.addingTimeInterval(2 * 86_400)
        )
        precondition(queue.isEmpty == false)

        let state = PersistedLearningState(
            progress: [entry.id: correct],
            savedItems: [
                SavedItem(
                    sourceWordID: entry.id,
                    sourceWord: entry.word,
                    kind: "example",
                    content: "Small habits foster confidence."
                )
            ]
        )
        let backup = try BackupCodec.decode(BackupCodec.encode(state))
        precondition(backup.progress.count == 1)
        precondition(backup.savedItems.count == 1)

        print("ShiciCore self-check passed.")
    }
}
