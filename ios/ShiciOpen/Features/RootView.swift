import SwiftUI

struct RootView: View {
    var body: some View {
        ZStack {
            PaperBackground()
            TabView {
                NavigationStack { StudyScreen() }
                    .tabItem { Label("学习", systemImage: "book.pages") }
                NavigationStack { SavedScreen() }
                    .tabItem { Label("收藏", systemImage: "bookmark") }
                NavigationStack { SearchScreen() }
                    .tabItem { Label("搜索", systemImage: "magnifyingglass") }
                NavigationStack { SettingsScreen() }
                    .tabItem { Label("设置", systemImage: "gearshape") }
            }
            .background(.clear)
        }
    }
}
