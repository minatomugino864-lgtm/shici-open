import ShiciCore
import SwiftUI

struct SavedScreen: View {
    @EnvironmentObject private var store: LearningStore

    var body: some View {
        ScrollView {
            VStack(spacing: 12) {
                if store.savedItems.isEmpty {
                    VStack(spacing: 12) {
                        Image(systemName: "bookmark")
                            .font(.system(size: 44))
                        Text("还没有收藏")
                            .font(AppTheme.bodyFont(24))
                        Text("答题后的词典页可以收藏单词、短语、例句和笔记。")
                            .font(AppTheme.bodyFont(14))
                            .foregroundStyle(AppTheme.accent.opacity(0.65))
                    }
                    .padding(.top, 80)
                } else {
                    ForEach(store.savedItems) { item in
                        VStack(alignment: .leading, spacing: 7) {
                            HStack {
                                Text(item.kind.uppercased())
                                    .font(.system(size: 11, design: .monospaced))
                                Spacer()
                                Button {
                                    store.deleteSaved(item)
                                } label: {
                                    Image(systemName: "trash")
                                }
                            }
                            Text(item.content)
                                .font(AppTheme.bodyFont(16))
                            Text("来自 \(item.sourceWord)")
                                .font(AppTheme.bodyFont(12))
                                .foregroundStyle(AppTheme.accent.opacity(0.55))
                        }
                        .paperCard()
                    }
                }
            }
            .padding(18)
        }
        .background(.clear)
        .navigationTitle("收藏与笔记")
    }
}
