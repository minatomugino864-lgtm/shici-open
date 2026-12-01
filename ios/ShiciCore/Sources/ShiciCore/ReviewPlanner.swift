import Foundation

public struct ReviewPlan: Equatable, Sendable {
    public let value: Int
    public let intervalDays: Int?
    public let title: String

    public init(value: Int, intervalDays: Int?, title: String) {
        self.value = value
        self.intervalDays = intervalDays
        self.title = title
    }
}

public enum ReviewPlanner {
    public static let distantFuture = Date.distantFuture

    public static func plans(intervals: [Int]) -> [ReviewPlan] {
        let valid = intervals.count == 5 ? intervals : [30, 14, 7, 3, 1]
        return [
            ReviewPlan(value: 0, intervalDays: nil, title: "不再复习")
        ] + valid.enumerated().map { index, days in
            ReviewPlan(
                value: index + 1,
                intervalDays: days,
                title: days == 1 ? "明天复习" : "\(days) 天后复习"
            )
        }
    }

    public static func queue(
        entries: [WordEntry],
        progress: [String: ProgressRecord],
        dailyGoal: Int,
        now: Date = .now
    ) -> [WordEntry] {
        let due = entries.filter { entry in
            guard let record = progress[entry.id] else { return false }
            return record.lastRating != .mastered && record.nextReviewAt <= now
        }
        let fresh = entries.filter { progress[$0.id] == nil }
        return Array((due + fresh).prefix(max(1, dailyGoal)))
    }

    public static func record(
        entry: WordEntry,
        current: ProgressRecord?,
        answeredCorrectly: Bool?,
        planValue: Int,
        intervals: [Int],
        now: Date = .now
    ) -> ProgressRecord {
        let plan = plans(intervals: intervals).first { $0.value == planValue }
            ?? plans(intervals: intervals)[3]
        var record = current ?? ProgressRecord(wordID: entry.id)
        record.stage = plan.value
        record.lastReviewedAt = now
        record.updatedAt = now
        if answeredCorrectly == true { record.correctCount += 1 }
        if answeredCorrectly == false { record.incorrectCount += 1 }
        if let days = plan.intervalDays {
            record.lastRating = answeredCorrectly == false ? .incorrect : .reinforce
            record.nextReviewAt = now.addingTimeInterval(TimeInterval(days * 86_400))
            record.isWrongWord = answeredCorrectly == false
        } else {
            record.lastRating = .mastered
            record.nextReviewAt = distantFuture
            record.isWrongWord = false
        }
        return record
    }

    public static func reschedule(
        entry: WordEntry,
        current: ProgressRecord,
        answeredCorrectly: Bool?,
        planValue: Int,
        intervals: [Int],
        now: Date = .now
    ) -> ProgressRecord {
        let allPlans = plans(intervals: intervals)
        let plan = allPlans.first { $0.value == planValue } ?? allPlans[3]
        var record = current
        record.stage = plan.value
        record.updatedAt = now
        if let days = plan.intervalDays {
            let reviewedAt = current.lastReviewedAt ?? now
            record.lastRating = answeredCorrectly == false ? .incorrect : .reinforce
            record.nextReviewAt = reviewedAt.addingTimeInterval(
                TimeInterval(days * 86_400)
            )
            record.isWrongWord = answeredCorrectly == false
        } else {
            record.lastRating = .mastered
            record.nextReviewAt = distantFuture
            record.isWrongWord = false
        }
        return record
    }

    public static func answerChoices(
        entries: [WordEntry],
        target: WordEntry,
        random: inout some RandomNumberGenerator
    ) -> [String] {
        let unique = Array(Set(entries.map(\.primaryMeaning)))
        var choices = [target.primaryMeaning]
        while choices.count < min(4, max(1, unique.count)) {
            if let candidate = unique.randomElement(using: &random),
               !choices.contains(candidate) {
                choices.append(candidate)
            }
        }
        choices.shuffle(using: &random)
        return choices
    }
}

public enum StableWordID {
    public static func normalize(_ value: String) -> String {
        value
            .precomposedStringWithCompatibilityMapping
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .lowercased()
            .split(whereSeparator: \.isWhitespace)
            .joined(separator: " ")
    }

    public static func make(collectionID: String, word: String) -> String {
        "\(collectionID):\(normalize(word))"
    }
}
