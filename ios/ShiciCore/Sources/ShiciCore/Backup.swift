import Foundation

public struct PortableBackup: Codable, Sendable {
    public let schemaVersion: Int
    public let kind: String
    public let exportedAt: Date
    public let app: BackupApp
    public let settings: LearningSettings
    public let progress: [ProgressRecord]
    public let savedItems: [SavedItem]

    public struct BackupApp: Codable, Sendable {
        public let name: String
        public let version: String
        public let build: String

        public init(name: String, version: String, build: String) {
            self.name = name
            self.version = version
            self.build = build
        }
    }

    public init(
        schemaVersion: Int = 1,
        kind: String = "shici-ios-backup",
        exportedAt: Date = .now,
        app: BackupApp = BackupApp(name: "拾词 Shici", version: "0.1.0", build: "ios"),
        settings: LearningSettings,
        progress: [ProgressRecord],
        savedItems: [SavedItem]
    ) {
        self.schemaVersion = schemaVersion
        self.kind = kind
        self.exportedAt = exportedAt
        self.app = app
        self.settings = settings
        self.progress = progress
        self.savedItems = savedItems
    }
}

public enum BackupCodec {
    public static func encode(_ state: PersistedLearningState) throws -> Data {
        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return try encoder.encode(
            PortableBackup(
                settings: state.settings,
                progress: Array(state.progress.values),
                savedItems: state.savedItems
            )
        )
    }

    public static func decode(_ data: Data) throws -> PortableBackup {
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return try decoder.decode(PortableBackup.self, from: data)
    }
}
