<p align="center">
  <img src="./docs/screenshots/hero-banner.png" alt="拾词 Shici：不要只记住一个翻译，试着真正理解一个单词" />
</p>

<h1 align="center">拾词 · Shici Open</h1>

<p align="center">
  一个词典驱动、复习节奏自主可控、本地优先的跨平台开源词汇学习工具。
</p>

<p align="center">
  <a href="https://github.com/minatomugino864-lgtm/shici-open/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/minatomugino864-lgtm/shici-open/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <a href="https://github.com/minatomugino864-lgtm/shici-open/releases"><img alt="Release" src="https://img.shields.io/github/v/release/minatomugino864-lgtm/shici-open?include_prereleases" /></a>
  <img alt="License" src="https://img.shields.io/badge/license-MIT-0350d1" />
</p>

[English README](./README.en.md) · [在线体验](https://minatomugino864-lgtm.github.io/shici-open/) · [设计规范](./docs/DESIGN_SYSTEM.md) · [数据格式](./docs/DATA_FORMATS.md)

> 不要只记住一个翻译，试着真正理解一个单词。

## 为什么做拾词

许多背词工具把单词压缩成“词 + 一个中文翻译”。但真正理解一个词，往往还需要
英文释义、多个词性、搭配、例句、语法信息和真实语境。

拾词让词典成为学习界面的自然组成部分，同时把“下次什么时候复习”这个判断明确
交给学习者。你可以带自己的词表、自己的词典，也可以在不需要账户的情况下离线学习。

这是「拾词」的全新开源版本，与私人部署版本完全隔离。本仓库不包含私人站点、
私人学习数据、牛津词典正文、商业录音或私人考试词库。

## 核心特色

### Dictionary-first

- 学习完成后直接展开完整词典正文
- 英文释义、中文释义、词性、例句、短语、词形和用法提示
- 可收藏单词、短语、例句、选中文字和个人笔记
- 词表与词典是两个独立资料库，可以自由组合

### User-controlled review

- 六档复习滑杆：已掌握、30 / 14 / 7 / 3 / 1 天
- 默认节奏与原 SwiftUI 版本一致
- 五个间隔全部可自定义
- 到期优先、答错重新入队、跳过恢复、已掌握后重新学习

拾词不声称比 Anki、FSRS 或 SM-2 更“科学”。它选择的是一条更透明的路径：
由学习者显式决定复习紧迫程度。

### Bring your own dictionary

- JSON 词表：完整字段和稳定 ID
- CSV / TSV / TXT：便于从现有资料整理
- JSON / CSV / TSV 词典：英文释义、词性、例句、搭配、HTML 正文
- 多词表、多词典切换
- 词典 HTML 使用白名单清洗，不执行脚本、不自动请求外部图片

首版内置 40 个词的合规示例。示例英文释义与音标来自固定版本
[ECDICT](https://github.com/skywind3000/ECDICT)（MIT）；原创例句、搭配和用法提示
由本项目编写。

### Local-first

- 无需账户，首屏即可学习
- 词表、词典、学习进度、收藏和笔记保存在 IndexedDB
- 学习进度和设置变更即时持久化
- 完整 JSON 备份包含资料库与学习数据
- PWA 可安装、离线启动

云端不会收到任何学习记录。代价是浏览器数据需要自己备份，详见
[隐私与数据所有权](./docs/PRIVACY.md)。

## 界面

| 学习 | 词典与复习滑杆 |
| --- | --- |
| ![移动端学习页](./docs/screenshots/mobile-study.png) | ![移动端词典页](./docs/screenshots/mobile-review-slider.png) |

| 设置与资料库 | 桌面端 |
| --- | --- |
| ![设置页](./docs/screenshots/mobile-settings.png) | ![桌面端](./docs/screenshots/desktop-study.png) |

## 快速开始

在线使用：<https://minatomugino864-lgtm.github.io/shici-open/>

本地开发：

```bash
git clone https://github.com/minatomugino864-lgtm/shici-open.git
cd shici-open
npm ci
npm run dev
```

生产构建：

```bash
npm run build
npm run preview
```

质量检查：

```bash
npm run typecheck
npm test
npm run test:e2e
npm run audit
```

要求 Node.js 22.13 或更新版本。

## 导入词表

最简单的 CSV：

```csv
word,meaning,phonetic
wander,漫步,/ˈwɒndə/
wayfarer,旅人,/ˈweɪfeərə/
```

也支持 `word`、`meaning`、`phonetic`、`tags` 表头和标准
[Shici Wordlist JSON](./docs/DATA_FORMATS.md#词表-json)。

## 导入词典

CSV 示例：

```csv
word,partOfSpeech,definition,translation,example,exampleTranslation,phonetic
wander,verb,to move without a fixed route,漫步,We wandered through the old town.,我们在老城里漫步。,/ˈwɒndə/
```

完整 JSON 支持多义项、例句、搭配、词形、同反义词、用法说明和经过清洗的
HTML 正文。字段定义见 [数据格式](./docs/DATA_FORMATS.md#词典-json)。

MDX / MDD 不会在浏览器中伪称“原生支持”。设计边界与本地转换建议见
[词典格式与路线图](./docs/DICTIONARY_FORMATS.md)。

## 平台支持

| 平台 / 能力 | 状态 |
| --- | --- |
| Chrome / Chromium 桌面 PWA | 已实现并自动化测试 |
| iPhone Safari / 添加到主屏幕 | 已实现；实体设备待人工验收 |
| 桌面 PWA 安装 | 已实现；Chromium 自动化测试 |
| macOS / Windows / Linux 浏览器 | 基于标准 Web 技术；未做全机型测试 |
| 原生 iOS | 源码实验阶段，需 Xcode 自签名构建；见 [`ios/README.md`](./ios/README.md) |
| 远程账户同步 | 不在 0.1.0 范围 |
| MDX/MDD 浏览器直读 | 未实现 |
| Tauri / Electron 安装包 | 未实现；桌面 PWA 已可覆盖主要场景 |

## 技术结构

```text
src/
  core/                 pure learning rules, importers, backup, IndexedDB
  components/           study, dictionary, saved, search, settings
  App.tsx               four-tab application shell
public/demo/            legally redistributable starter data
scripts/                sample generation and public-tree audit
tests/                  unit, integration and data provenance tests
e2e/                    mobile + desktop Playwright flows
ios/                    experimental native SwiftUI shell
docs/                   architecture, formats, privacy, design and audit
```

Web uses React 19, TypeScript, Vite and native IndexedDB. There is no backend,
authentication service, analytics SDK or external font CDN.

详细说明：[架构](./docs/ARCHITECTURE.md) · [部署](./docs/DEPLOYMENT.md) ·
[设计系统](./docs/DESIGN_SYSTEM.md)

## 数据备份

设置 → 数据备份 → 导出完整备份。备份为普通 JSON，包含词表、导入词典、学习记录、
收藏、笔记和设置。导入采用稳定 ID 合并，不删除已有记录；同时兼容旧版
`schemaVersion: 1` 学习记录。

清除 Safari 网站数据、无痕窗口到期或浏览器回收存储都会删除本地数据库。请保留
独立 JSON 备份。

## 许可

- 原创代码、文档和视觉：MIT
- 示例 ECDICT 数据：MIT，保留原版权声明
- ZCOOL KuaiLe、Mali 字体：SIL OFL 1.1
- 生产依赖：MIT / ISC / MPL-2.0 OR Apache-2.0

完整归属见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

## 参与贡献

欢迎 bug 修复、导入格式适配、可访问性改进、翻译与文档。开始前请阅读
[CONTRIBUTING.md](./CONTRIBUTING.md) 与 [SECURITY.md](./SECURITY.md)。

请不要提交商业词典、商业录音、来源不明的考试题库、个人学习记录、密钥或私人
部署地址。
