import CoreText
import SwiftUI
import UIKit

enum AppTheme {
    static let accent = Color(red: 3 / 255, green: 80 / 255, blue: 209 / 255)
    static let paper = Color(red: 1, green: 247 / 255, blue: 219 / 255)
    static let pink = Color(red: 1, green: 168 / 255, blue: 194 / 255)
    static let yellow = Color(red: 1, green: 194 / 255, blue: 20 / 255)
    static let green = Color(red: 46 / 255, green: 173 / 255, blue: 102 / 255)
    static let red = Color(red: 213 / 255, green: 64 / 255, blue: 105 / 255)

    static func bodyFont(_ size: CGFloat) -> Font {
        .custom("ZCOOLKuaiLe-Regular", size: size)
    }

    static func englishFont(_ size: CGFloat) -> Font {
        .custom("Mali-SemiBold", size: size)
    }

    static func registerFonts() {
        for name in ["ZCOOLKuaiLe-Regular", "Mali-SemiBold"] {
            guard
                let url = Bundle.main.url(
                    forResource: name,
                    withExtension: "ttf"
                )
            else {
                continue
            }
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }
}

struct PaperBackground: View {
    var body: some View {
        ZStack {
            AppTheme.paper
            RadialGradient(
                colors: [AppTheme.pink.opacity(0.2), .clear],
                center: .topLeading,
                startRadius: 0,
                endRadius: 320
            )
            RadialGradient(
                colors: [AppTheme.yellow.opacity(0.22), .clear],
                center: .bottomTrailing,
                startRadius: 0,
                endRadius: 350
            )
            Canvas { context, size in
                for index in 0..<180 {
                    let x = CGFloat((index * 83) % 997) / 997 * size.width
                    let y = CGFloat((index * 191) % 991) / 991 * size.height
                    let dot = CGRect(x: x, y: y, width: 1.2, height: 1.2)
                    context.fill(
                        Path(ellipseIn: dot),
                        with: .color(AppTheme.accent.opacity(0.06))
                    )
                }
            }
        }
        .ignoresSafeArea()
        .allowsHitTesting(false)
    }
}

struct PaperCard: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(16)
            .background(
                AppTheme.paper.opacity(0.96),
                in: RoundedRectangle(cornerRadius: 14, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(AppTheme.accent, lineWidth: 1.5)
            }
    }
}

extension View {
    func paperCard() -> some View {
        modifier(PaperCard())
    }
}
