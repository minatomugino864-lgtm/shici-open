import AVFoundation
import ShiciCore
import SwiftUI

struct DictionaryScreen: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var store: LearningStore
    let entry: WordEntry
    @State private var note = ""
    @State private var showNoteEditor = false
    private let speaker = AVSpeechSynthesizer()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    heading
                    if let dictionary = store.dictionaryEntry(for: entry) {
                        dictionaryBody(dictionary)
                    } else {
                        fallback
                    }
                    actions
                }
                .padding(18)
            }
            .background(PaperBackground())
            .navigationTitle(entry.word)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完成") { dismiss() }
                }
            }
            .sheet(isPresented: $showNoteEditor) {
                NavigationStack {
                    Form {
                        TextField("写下笔记或摘录", text: $note, axis: .vertical)
                            .lineLimit(5...12)
                    }
                    .navigationTitle("添加笔记")
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button("取消") { showNoteEditor = false }
                        }
                        ToolbarItem(placement: .confirmationAction) {
                            Button("保存") {
                                save(kind: "note", content: note)
                                showNoteEditor = false
                            }
                            .disabled(note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                        }
                    }
                }
            }
        }
    }

    private var heading: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(store.dictionary?.name ?? "词表释义")
                .font(AppTheme.bodyFont(12))
                .foregroundStyle(AppTheme.accent.opacity(0.58))
            HStack(alignment: .firstTextBaseline) {
                Text(entry.word)
                    .font(AppTheme.englishFont(34))
                Spacer()
                Button {
                    speak(entry.word)
                } label: {
                    Image(systemName: "speaker.wave.2")
                }
                Button {
                    save(kind: "word", content: entry.word)
                } label: {
                    Image(systemName: "bookmark")
                }
            }
            if let phonetic = store.dictionaryEntry(for: entry)?.phonetic ?? Optional(entry.phonetic),
               !phonetic.isEmpty {
                Text(phonetic)
                    .font(.system(.caption, design: .monospaced))
                    .foregroundStyle(AppTheme.accent.opacity(0.6))
            }
        }
        .paperCard()
    }

    private func dictionaryBody(_ dictionary: DictionaryEntry) -> some View {
        VStack(alignment: .leading, spacing: 16) {
            if let translations = dictionary.translations, !translations.isEmpty {
                VStack(alignment: .leading, spacing: 5) {
                    ForEach(translations, id: \.self) { Text($0) }
                }
                .padding(12)
                .background(
                    AppTheme.pink.opacity(0.12),
                    in: RoundedRectangle(cornerRadius: 11)
                )
            }
            ForEach(Array((dictionary.senses ?? []).enumerated()), id: \.offset) {
                index,
                sense in
                VStack(alignment: .leading, spacing: 7) {
                    HStack {
                        Text(sense.partOfSpeech.uppercased())
                            .font(.system(size: 11, design: .monospaced))
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .overlay(Capsule().stroke(AppTheme.accent.opacity(0.3)))
                        Spacer()
                        Text(String(format: "%02d", index + 1))
                            .font(AppTheme.englishFont(12))
                            .foregroundStyle(AppTheme.accent.opacity(0.3))
                    }
                    Text(sense.definition)
                        .font(.system(.body, design: .rounded).weight(.medium))
                    if !sense.translation.isEmpty {
                        Text(sense.translation)
                            .foregroundStyle(AppTheme.accent.opacity(0.62))
                    }
                    ForEach(sense.examples, id: \.english) { example in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(example.english)
                            Text(example.chinese)
                                .font(AppTheme.bodyFont(13))
                                .foregroundStyle(AppTheme.accent.opacity(0.62))
                            Button("收藏例句") {
                                save(kind: "example", content: example.english)
                            }
                            .font(AppTheme.bodyFont(12))
                        }
                        .padding(10)
                        .background(
                            AppTheme.accent.opacity(0.04),
                            in: RoundedRectangle(cornerRadius: 9)
                        )
                    }
                    Divider().overlay(AppTheme.accent.opacity(0.16))
                }
            }
            if let phrases = dictionary.phrases, !phrases.isEmpty {
                VStack(alignment: .leading, spacing: 9) {
                    Text("短语与搭配").font(AppTheme.bodyFont(17))
                    ForEach(phrases, id: \.phrase) { phrase in
                        Button {
                            save(kind: "phrase", content: phrase.phrase)
                        } label: {
                            HStack {
                                Text(phrase.phrase)
                                    .font(AppTheme.englishFont(15))
                                Spacer()
                                Text(phrase.meaning)
                                    .foregroundStyle(AppTheme.accent.opacity(0.62))
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            if let usage = dictionary.usageNote, !usage.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    Text("用法提示").font(AppTheme.bodyFont(17))
                    Text(usage)
                }
            }
        }
        .paperCard()
    }

    private var fallback: some View {
        VStack(alignment: .leading, spacing: 7) {
            Text("词表基础释义")
                .font(AppTheme.bodyFont(12))
                .foregroundStyle(AppTheme.accent.opacity(0.58))
            Text(entry.primaryMeaning)
            Text("当前词典未收录该词，但学习与复习仍可正常使用。")
                .font(AppTheme.bodyFont(12))
                .foregroundStyle(AppTheme.accent.opacity(0.58))
        }
        .paperCard()
    }

    private var actions: some View {
        VStack(spacing: 9) {
            Button("添加笔记") {
                note = ""
                showNoteEditor = true
            }
            .buttonStyle(PrimaryButtonStyle())
            if store.state.progress[entry.id]?.lastRating == .mastered {
                Button("重新加入学习") {
                    store.record(
                        entry: entry,
                        correct: false,
                        plan: 5
                    )
                }
                .font(AppTheme.bodyFont(14))
            }
        }
    }

    private func save(kind: String, content: String) {
        store.save(entry: entry, kind: kind, content: content, note: "")
    }

    private func speak(_ word: String) {
        let utterance = AVSpeechUtterance(string: word)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        utterance.rate = 0.44
        speaker.speak(utterance)
    }
}
