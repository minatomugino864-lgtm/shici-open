import AVFoundation
import ShiciCore
import SwiftUI

struct StudyScreen: View {
    @EnvironmentObject private var store: LearningStore
    @State private var queue: [WordEntry] = []
    @State private var index = 0
    @State private var selectedAnswer: String?
    @State private var choices: [String] = []
    @State private var plan = 3
    @State private var completed = 0
    @State private var showDictionary = false

    private let speaker = AVSpeechSynthesizer()

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if index >= queue.count {
                    completion
                } else {
                    let entry = queue[index]
                    progress
                    question(entry)
                    if selectedAnswer != nil {
                        result(entry)
                        Button(
                            index + 1 < queue.count ? "下一个单词" : "完成本轮",
                            action: next
                        )
                        .buttonStyle(PrimaryButtonStyle())
                        Button("查看词典与笔记") {
                            showDictionary = true
                        }
                        .buttonStyle(PrimaryButtonStyle())
                    } else {
                        Text("选择答案后立即保存；也可以返回后从搜索页恢复。")
                            .font(AppTheme.bodyFont(12))
                            .foregroundStyle(AppTheme.accent.opacity(0.58))
                    }
                }
            }
            .padding(18)
        }
        .background(.clear)
        .navigationTitle("拾词")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear(perform: start)
        .sheet(isPresented: $showDictionary) {
            if index < queue.count {
                DictionaryScreen(entry: queue[index])
                    .environmentObject(store)
            }
        }
    }

    private var progress: some View {
        HStack {
            Image(systemName: "calendar")
            ProgressView(
                value: Double(completed),
                total: Double(max(queue.count, 1))
            )
            Text("\(completed) / \(max(queue.count, 1))")
                .font(AppTheme.englishFont(13))
        }
        .padding(10)
        .background(
            AppTheme.paper.opacity(0.95),
            in: RoundedRectangle(cornerRadius: 11)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 11).stroke(AppTheme.pink)
        }
    }

    private func question(_ entry: WordEntry) -> some View {
        VStack(spacing: 15) {
            Text(store.collection.name)
                .font(AppTheme.bodyFont(12))
                .foregroundStyle(AppTheme.accent.opacity(0.58))
            Button {
                speak(entry.word)
            } label: {
                HStack {
                    Text(entry.word)
                        .font(AppTheme.englishFont(38))
                    Image(systemName: "speaker.wave.2")
                }
            }
            .foregroundStyle(AppTheme.accent)
            ForEach(choices, id: \.self) { choice in
                Button {
                    choose(choice, entry: entry)
                } label: {
                    HStack {
                        Text(choice)
                            .multilineTextAlignment(.leading)
                        Spacer()
                        if let selectedAnswer {
                            if choice == entry.primaryMeaning {
                                Image(systemName: "checkmark.circle.fill")
                            } else if choice == selectedAnswer {
                                Image(systemName: "xmark.circle.fill")
                            }
                        }
                    }
                    .padding(14)
                    .foregroundStyle(
                        selectedAnswer == nil
                            ? AppTheme.accent
                            : choice == entry.primaryMeaning
                                ? AppTheme.green
                                : choice == selectedAnswer
                                    ? AppTheme.red
                                    : AppTheme.accent.opacity(0.5)
                    )
                    .background(
                        AppTheme.paper,
                        in: RoundedRectangle(cornerRadius: 11)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 11)
                            .stroke(AppTheme.accent, lineWidth: 1.5)
                    }
                }
                .disabled(selectedAnswer != nil)
            }
        }
        .paperCard()
    }

    private func result(_ entry: WordEntry) -> some View {
        let correct = selectedAnswer == entry.primaryMeaning
        let plans = ReviewPlanner.plans(intervals: store.state.settings.reviewIntervals)
        return VStack(alignment: .leading, spacing: 12) {
            Label(
                correct ? "回答正确" : "这次没选对",
                systemImage: correct ? "checkmark.circle" : "xmark.circle"
            )
            .font(AppTheme.bodyFont(18))
            .foregroundStyle(correct ? AppTheme.green : AppTheme.red)
            Text("下一次：\(plans[plan].title)")
                .font(AppTheme.bodyFont(20))
            Slider(
                value: Binding(
                    get: { Double(plan) },
                    set: {
                        plan = Int($0)
                        store.reschedule(entry: entry, correct: correct, plan: plan)
                    }
                ),
                in: 0...5,
                step: 1
            )
            .tint(AppTheme.accent)
            HStack {
                Text("不再复习")
                Spacer()
                Text("\(store.state.settings.reviewIntervals.last ?? 1) 天后")
            }
            .font(AppTheme.bodyFont(12))
            .foregroundStyle(AppTheme.accent.opacity(0.58))
        }
        .paperCard()
    }

    private var completion: some View {
        VStack(spacing: 15) {
            Image(systemName: "checkmark.circle")
                .font(.system(size: 54))
                .foregroundStyle(AppTheme.green)
            Text("本轮学习完成")
                .font(AppTheme.bodyFont(28))
            Text("已完成 \(completed) 次学习，记录保存在本机。")
                .foregroundStyle(AppTheme.accent.opacity(0.65))
            Button("再来一轮", action: start)
                .buttonStyle(PrimaryButtonStyle())
        }
        .frame(maxWidth: .infinity)
        .paperCard()
    }

    private func start() {
        queue = ReviewPlanner.queue(
            entries: store.entries,
            progress: store.state.progress,
            dailyGoal: store.state.settings.dailyGoal
        )
        index = 0
        selectedAnswer = nil
        completed = 0
        if let first = queue.first {
            choices = makeChoices(first)
            if store.state.settings.autoPronounce {
                speak(first.word)
            }
        }
    }

    private func choose(_ choice: String, entry: WordEntry) {
        guard selectedAnswer == nil else { return }
        selectedAnswer = choice
        let correct = choice == entry.primaryMeaning
        plan = correct ? 3 : 5
        store.record(
            entry: entry,
            correct: correct,
            plan: plan
        )
    }

    private func next() {
        completed += 1
        selectedAnswer = nil
        if index + 1 < queue.count {
            index += 1
            choices = makeChoices(queue[index])
        } else {
            index += 1
        }
    }

    private func makeChoices(_ target: WordEntry) -> [String] {
        var generator = SystemRandomNumberGenerator()
        return ReviewPlanner.answerChoices(
            entries: store.entries,
            target: target,
            random: &generator
        )
    }

    private func speak(_ word: String) {
        let utterance = AVSpeechUtterance(string: word)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        utterance.rate = 0.44
        speaker.speak(utterance)
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(AppTheme.bodyFont(16))
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .foregroundStyle(.white)
            .background(
                AppTheme.accent,
                in: Capsule()
            )
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}
