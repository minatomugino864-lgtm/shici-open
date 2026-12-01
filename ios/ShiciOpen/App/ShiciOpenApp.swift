import SwiftUI
import ShiciCore

@main
struct ShiciOpenApp: App {
    @StateObject private var store = LearningStore()

    init() {
        AppTheme.registerFonts()
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .tint(AppTheme.accent)
                .font(AppTheme.bodyFont(16))
                .background(AppTheme.paper)
        }
    }
}
