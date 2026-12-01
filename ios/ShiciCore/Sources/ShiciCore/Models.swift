import Foundation

public struct WordListPack: Codable, Sendable {
    public let schemaVersion: Int
    public let kind: String
    public let id: String
    public let name: String
    public let description: String?
    public let language: String
    public let license: String?
    public let entries: [WordEntryInput]

    public init(
        schemaVersion: Int,
        kind: String,
        id: String,
        name: String,
        description: String? = nil,
        language: String,
        license: String? = nil,
        entries: [WordEntryInput]
    ) {
        self.schemaVersion = schemaVersion
        self.kind = kind
        self.id = id
        self.name = name
        self.description = description
        self.language = language
        self.license = license
        self.entries = entries
    }
}

public struct WordEntryInput: Codable, Sendable {
    public let id: String?
    public let word: String
    public let phonetic: String?
    public let primaryMeaning: String
    public let tags: [String]?

    public init(
        id: String? = nil,
        word: String,
        phonetic: String? = nil,
        primaryMeaning: String,
        tags: [String]? = nil
    ) {
        self.id = id
        self.word = word
        self.phonetic = phonetic
        self.primaryMeaning = primaryMeaning
        self.tags = tags
    }
}

public struct WordEntry: Codable, Hashable, Identifiable, Sendable {
    public let id: String
    public let word: String
    public let normalizedWord: String
    public let phonetic: String
    public let primaryMeaning: String
    public let tags: [String]

    public init(
        id: String,
        word: String,
        normalizedWord: String,
        phonetic: String,
        primaryMeaning: String,
        tags: [String]
    ) {
        self.id = id
        self.word = word
        self.normalizedWord = normalizedWord
        self.phonetic = phonetic
        self.primaryMeaning = primaryMeaning
        self.tags = tags
    }
}

public struct DictionaryPack: Codable, Sendable {
    public let schemaVersion: Int
    public let kind: String
    public let id: String
    public let name: String
    public let language: String
    public let license: String
    public let entries: [DictionaryEntry]
}

public struct DictionaryEntry: Codable, Hashable, Sendable {
    public let word: String
    public let phonetic: String?
    public let senses: [DictionarySense]?
    public let translations: [String]?
    public let phrases: [DictionaryPhrase]?
    public let forms: [String]?
    public let usageNote: String?
}

public struct DictionarySense: Codable, Hashable, Sendable {
    public let partOfSpeech: String
    public let definition: String
    public let translation: String
    public let examples: [DictionaryExample]
}

public struct DictionaryExample: Codable, Hashable, Sendable {
    public let english: String
    public let chinese: String
}

public struct DictionaryPhrase: Codable, Hashable, Sendable {
    public let phrase: String
    public let meaning: String
}

public enum ReviewRating: String, Codable, Sendable {
    case incorrect
    case reinforce
    case mastered
}

public struct ProgressRecord: Codable, Sendable {
    public var wordID: String
    public var stage: Int
    public var correctCount: Int
    public var incorrectCount: Int
    public var nextReviewAt: Date
    public var lastReviewedAt: Date?
    public var lastRating: ReviewRating?
    public var isWrongWord: Bool
    public var updatedAt: Date

    public init(
        wordID: String,
        stage: Int = 0,
        correctCount: Int = 0,
        incorrectCount: Int = 0,
        nextReviewAt: Date = .now,
        lastReviewedAt: Date? = nil,
        lastRating: ReviewRating? = nil,
        isWrongWord: Bool = false,
        updatedAt: Date = .now
    ) {
        self.wordID = wordID
        self.stage = stage
        self.correctCount = correctCount
        self.incorrectCount = incorrectCount
        self.nextReviewAt = nextReviewAt
        self.lastReviewedAt = lastReviewedAt
        self.lastRating = lastRating
        self.isWrongWord = isWrongWord
        self.updatedAt = updatedAt
    }
}

public struct SavedItem: Codable, Identifiable, Hashable, Sendable {
    public let id: UUID
    public let sourceWordID: String
    public let sourceWord: String
    public let kind: String
    public let content: String
    public let note: String
    public let createdAt: Date
    public var updatedAt: Date

    public init(
        id: UUID = UUID(),
        sourceWordID: String,
        sourceWord: String,
        kind: String,
        content: String,
        note: String = "",
        createdAt: Date = .now,
        updatedAt: Date = .now
    ) {
        self.id = id
        self.sourceWordID = sourceWordID
        self.sourceWord = sourceWord
        self.kind = kind
        self.content = content
        self.note = note
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

public struct LearningSettings: Codable, Sendable {
    public var dailyGoal: Int
    public var autoPronounce: Bool
    public var reviewIntervals: [Int]

    public init(
        dailyGoal: Int = 20,
        autoPronounce: Bool = true,
        reviewIntervals: [Int] = [30, 14, 7, 3, 1]
    ) {
        self.dailyGoal = dailyGoal
        self.autoPronounce = autoPronounce
        self.reviewIntervals = reviewIntervals
    }
}

public struct PersistedLearningState: Codable, Sendable {
    public var progress: [String: ProgressRecord]
    public var savedItems: [SavedItem]
    public var settings: LearningSettings

    public init(
        progress: [String: ProgressRecord] = [:],
        savedItems: [SavedItem] = [],
        settings: LearningSettings = LearningSettings()
    ) {
        self.progress = progress
        self.savedItems = savedItems
        self.settings = settings
    }
}
