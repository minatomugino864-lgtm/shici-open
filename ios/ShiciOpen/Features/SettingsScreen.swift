import ShiciCore
import SwiftUI
import UniformTypeIdentifiers

struct SettingsScreen: View {
    @EnvironmentObject private var store: LearningStore
    @State private var showWordListImporter = false
    @State private var showDictionaryImporter = false
    @State private var backupDocument: JSONDocument?
    @State private var exportBackup = false

    var body: some View {
        Form {
            Section("每日计划") {
                Stepper(
                    "每日目标 \(store.state.settings.dailyGoal) 词",
                    value: Binding(
                        get: { store.state.settings.dailyGoal },
                        set: store.setDailyGoal
                    ),
                    in: 5...200,
                    step: 5
                )
                Toggle(
                    "自动朗读",
                    isOn: Binding(
                        get: { store.state.settings.autoPronounce },
                        set: store.setAutoPronounce
                    )
                )
            }

            Section("资料库") {
                LabeledContent("当前词表", value: store.collection.name)
                LabeledContent("词条", value: "\(store.entries.count)")
                LabeledContent("当前词典", value: store.dictionary?.name ?? "未导入")
                Button("导入词表 JSON") {
                    showWordListImporter = true
                }
                Button("导入词典 JSON") {
                    showDictionaryImporter = true
                }
            }

            Section("复习节奏") {
                LabeledContent(
                    "六级默认档",
                    value: store.state.settings.reviewIntervals
                        .map(String.init)
                        .joined(separator: " / ")
                )
                Text("iOS 实验版首版展示默认五档；逐档编辑与 Web 版保持一致的计划见路线图。")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }

            Section("数据所有权") {
                Button("准备完整备份") {
                    if let data = store.makeBackupData() {
                        backupDocument = JSONDocument(data: data)
                        exportBackup = true
                    }
                }
                Text("学习数据保存在本机 UserDefaults；备份是普通 JSON。原生版首版不自动同步。")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }

            Section("关于") {
                LabeledContent("版本", value: "Shici Open 0.1.0 · iOS 实验版")
                Text("MIT License · 示例数据来自固定版本 ECDICT（MIT）")
                    .font(.footnote)
            }
        }
        .scrollContentBackground(.hidden)
        .navigationTitle("设置")
        .fileImporter(
            isPresented: $showWordListImporter,
            allowedContentTypes: [.json]
        ) { result in
            if case .success(let url) = result {
                store.importWordList(url)
            }
        }
        .fileImporter(
            isPresented: $showDictionaryImporter,
            allowedContentTypes: [.json]
        ) { result in
            if case .success(let url) = result {
                store.importDictionary(url)
            }
        }
        .fileExporter(
            isPresented: $exportBackup,
            document: backupDocument,
            contentType: .json,
            defaultFilename: "shici-ios-backup"
        ) { _ in
            backupDocument = nil
        }
    }
}

struct JSONDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.json] }
    let data: Data

    init(data: Data) {
        self.data = data
    }

    init(configuration: ReadConfiguration) throws {
        guard let data = configuration.file.regularFileContents else {
            throw CocoaError(.fileReadCorruptFile)
        }
        self.data = data
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}
