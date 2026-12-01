import Foundation
import ShiciCore

@MainActor
final class LearningStore: ObservableObject {
    @Published private(set) var collection: WordListPack
    @Published private(set) var dictionary: DictionaryPack?
    @Published private(set) var dictionaryByWord: [String: DictionaryEntry] = [:]
    @Published private(set) var state: PersistedLearningState
    @Published var lastError: String? = nil

    private let stateKey = "shici-open-state-v1"
    private let decoder = JSONDecoder()
    private let encoder = JSONEncoder()

    init() {
        decoder.keyDecodingStrategy = .useDefaultKeys
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]

        do {
            collection = try Self.loadCollection()
            dictionary = try? Self.loadDictionary()
            dictionaryByWord = Dictionary(
                uniqueKeysWithValues: (dictionary?.entries ?? []).map {
                    (StableWordID.normalize($0.word), $0)
                }
            )
        } catch {
            collection = WordListPack(
                schemaVersion: 1,
                kind: "shici-wordlist",
                id: "empty",
                name: "Empty",
                language: "en",
                entries: []
            )
            dictionary = nil
            lastError = "内置示例词表读取失败：\(error.localizedDescription)"
        }
        state = Self.loadState(key: stateKey)
    }

    var entries: [WordEntry] {
        collection.entries.compactMap { input in
            let normalized = StableWordID.normalize(input.word)
            guard !normalized.isEmpty else { return nil }
            return WordEntry(
                id: StableWordID.make(
                    collectionID: collection.id,
                    word: normalized
                ),
                word: input.word,
                normalizedWord: normalized,
                phonetic: input.phonetic ?? "",
                primaryMeaning: input.primaryMeaning,
                tags: input.tags ?? []
            )
        }
    }

    var savedItems: [SavedItem] {
        state.savedItems.sorted { $0.updatedAt > $1.updatedAt }
    }

    func record(
        entry: WordEntry,
        correct: Bool,
        plan: Int
    ) {
        state.progress[entry.id] = ReviewPlanner.record(
            entry: entry,
            current: state.progress[entry.id],
            answeredCorrectly: correct,
            planValue: plan,
            intervals: state.settings.reviewIntervals
        )
        persist()
    }

    func markMastered(entry: WordEntry) {
        state.progress[entry.id] = ReviewPlanner.record(
            entry: entry,
            current: state.progress[entry.id],
            answeredCorrectly: nil,
            planValue: 0,
            intervals: state.settings.reviewIntervals
        )
        persist()
    }

    func reschedule(entry: WordEntry, correct: Bool, plan: Int) {
        guard let current = state.progress[entry.id] else {
            record(entry: entry, correct: correct, plan: plan)
            return
        }
        state.progress[entry.id] = ReviewPlanner.reschedule(
            entry: entry,
            current: current,
            answeredCorrectly: correct,
            planValue: plan,
            intervals: state.settings.reviewIntervals
        )
        persist()
    }

    func save(
        entry: WordEntry,
        kind: String,
        content: String,
        note: String
    ) {
        let item = SavedItem(
            sourceWordID: entry.id,
            sourceWord: entry.word,
            kind: kind,
            content: content,
            note: note
        )
        state.savedItems.insert(item, at: 0)
        persist()
    }

    func deleteSaved(_ item: SavedItem) {
        state.savedItems.removeAll { $0.id == item.id }
        persist()
    }

    func setDailyGoal(_ value: Int) {
        state.settings.dailyGoal = min(200, max(5, value))
        persist()
    }

    func setAutoPronounce(_ value: Bool) {
        state.settings.autoPronounce = value
        persist()
    }

    func importWordList(_ url: URL) {
        do {
            let data = try Data(contentsOf: url)
            let pack = try decoder.decode(WordListPack.self, from: data)
            guard pack.kind == "shici-wordlist", pack.entries.count >= 2 else {
                throw ImportIssue.invalidFormat
            }
            collection = pack
            persist()
        } catch {
            lastError = "词表导入失败：\(error.localizedDescription)"
        }
    }

    func importDictionary(_ url: URL) {
        do {
            let data = try Data(contentsOf: url)
            let pack = try decoder.decode(DictionaryPack.self, from: data)
            guard pack.kind == "shici-dictionary" else {
                throw ImportIssue.invalidFormat
            }
            dictionary = pack
            dictionaryByWord = Dictionary(
                uniqueKeysWithValues: pack.entries.map {
                    (StableWordID.normalize($0.word), $0)
                }
            )
            persist()
        } catch {
            lastError = "词典导入失败：\(error.localizedDescription)"
        }
    }

    func dictionaryEntry(for entry: WordEntry) -> DictionaryEntry? {
        dictionaryByWord[entry.normalizedWord]
    }

    func makeBackupData() -> Data? {
        try? BackupCodec.encode(state)
    }

    private func persist() {
        do {
            let data = try encoder.encode(state)
            UserDefaults.standard.set(data, forKey: stateKey)
        } catch {
            lastError = "本地数据保存失败：\(error.localizedDescription)"
        }
    }

    private static func loadState(key: String) -> PersistedLearningState {
        guard
            let data = UserDefaults.standard.data(forKey: key),
            let state = try? JSONDecoder().decode(
                PersistedLearningState.self,
                from: data
            )
        else {
            return PersistedLearningState()
        }
        return state
    }

    private static func loadCollection() throws -> WordListPack {
        guard
            let url = Bundle.main.url(
                forResource: "open-starter.wordlist",
                withExtension: "json"
            )
        else {
            throw ImportIssue.missingDemoData
        }
        return try JSONDecoder().decode(
            WordListPack.self,
            from: Data(contentsOf: url)
        )
    }

    private static func loadDictionary() throws -> DictionaryPack {
        guard
            let url = Bundle.main.url(
                forResource: "open-starter.dictionary",
                withExtension: "json"
            )
        else {
            throw ImportIssue.missingDemoData
        }
        return try JSONDecoder().decode(
            DictionaryPack.self,
            from: Data(contentsOf: url)
        )
    }
}

private enum ImportIssue: LocalizedError {
    case invalidFormat
    case missingDemoData

    var errorDescription: String? {
        switch self {
        case .invalidFormat:
            "文件不是有效的 Shici JSON。"
        case .missingDemoData:
            "应用资源中缺少示例数据。"
        }
    }
}
