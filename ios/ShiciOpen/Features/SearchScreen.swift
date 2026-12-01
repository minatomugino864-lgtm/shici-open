import ShiciCore
import SwiftUI

struct SearchScreen: View {
    @EnvironmentObject private var store: LearningStore
    @State private var query = ""

    private var results: [WordEntry] {
        let key = StableWordID.normalize(query)
        guard !key.isEmpty else { return [] }
        return store.entries.filter {
            $0.normalizedWord.contains(key) ||
            $0.primaryMeaning.localizedCaseInsensitiveContains(query)
        }
    }

    var body: some View {
        List(results) { entry in
            NavigationLink {
                DictionaryScreen(entry: entry)
            } label: {
                VStack(alignment: .leading, spacing: 4) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(entry.word)
                            .font(AppTheme.englishFont(23))
                        Text(entry.phonetic)
                            .font(.system(.caption, design: .monospaced))
                            .foregroundStyle(.secondary)
                    }
                    Text(entry.primaryMeaning)
                        .font(AppTheme.bodyFont(14))
                }
                .padding(.vertical, 4)
            }
        }
        .scrollContentBackground(.hidden)
        .searchable(text: $query, prompt: "搜索单词或释义")
        .navigationTitle("搜索")
    }
}
