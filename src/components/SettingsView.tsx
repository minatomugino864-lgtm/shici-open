import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  BookOpenText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  HardDrive,
  Languages,
  LibraryBig,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Volume2,
  X
} from "lucide-react";
import {
  BackupError,
  parseBackup,
  type ParsedBackup
} from "../core/backup";
import { DEFAULT_REVIEW_INTERVALS } from "../core/review";
import type { ImportPreview } from "../core/types";
import {
  downloadBackup,
  type ShiciStore
} from "../core/use-shici-store";

const REPOSITORY_URL =
  "https://github.com/minatomugino864-lgtm/shici-open";

type PendingImport = {
  parsed: ParsedBackup;
  preview: ImportPreview;
  importSettings: boolean;
};

export function SettingsView({
  store,
  onToast
}: {
  store: ShiciStore;
  onToast: (message: string) => void;
}) {
  const wordlistInputRef = useRef<HTMLInputElement>(null);
  const dictionaryInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(
    null
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [intervalDraft, setIntervalDraft] = useState(
    store.settings.reviewIntervals.map(String)
  );

  useEffect(() => {
    setIntervalDraft(store.settings.reviewIntervals.map(String));
  }, [store.settings.reviewIntervals]);

  const progressValues = Object.values(store.activeProgress);
  const masteredCount = progressValues.filter(
    (item) => item.lastRating === "mastered"
  ).length;
  const activeDictionary = store.dictionaries.find(
    (item) => item.id === store.settings.activeDictionaryId
  );
  const backupHealth = useMemo(
    () =>
      getBackupHealth(
        store.backupMeta,
        progressValues.length,
        store.activeSnippets.length
      ),
    [store.activeSnippets.length, store.backupMeta, progressValues.length]
  );

  async function changeDailyGoal(delta: number) {
    const next = Math.max(
      5,
      Math.min(200, store.settings.dailyGoal + delta)
    );
    await store.updateSettings({ dailyGoal: next });
  }

  async function saveIntervals() {
    const intervals = intervalDraft.map(Number);
    try {
      await store.updateSettings({
        reviewIntervals: intervals as [
          number,
          number,
          number,
          number,
          number
        ]
      });
      onToast("复习间隔已保存");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "复习间隔无效");
    }
  }

  async function exportBackupFile() {
    setBusy("export");
    try {
      const backup = await store.exportBackup();
      downloadBackup(backup);
      onToast(
        `已导出 ${backup.studyProgress.length} 个学习词和 ${backup.savedSnippets.length} 条收藏`
      );
    } catch (error) {
      onToast(error instanceof Error ? error.message : "备份导出失败");
    } finally {
      setBusy(null);
    }
  }

  async function readBackup(file: File | undefined) {
    if (!file) return;
    setBusy("backup");
    try {
      const parsed = parseBackup(await file.text());
      const preview = await store.previewBackupImport(parsed);
      setPendingImport({ parsed, preview, importSettings: true });
    } catch (error) {
      onToast(
        error instanceof BackupError
          ? error.message
          : "无法读取这个备份文件"
      );
    } finally {
      setBusy(null);
      if (backupInputRef.current) backupInputRef.current.value = "";
    }
  }

  async function confirmBackupImport() {
    if (!pendingImport) return;
    setBusy("backup");
    try {
      const result = await store.applyBackup(
        pendingImport.parsed,
        pendingImport.importSettings
      );
      const changed =
        result.preview.progressInserted +
        result.preview.progressUpdated +
        result.preview.snippetsInserted +
        result.preview.snippetsUpdated +
        result.preview.collectionsAdded +
        result.preview.dictionariesAdded;
      onToast(
        changed > 0
          ? `导入完成，共合并 ${changed} 项数据`
          : "备份已读取，没有需要更新的记录"
      );
      setPendingImport(null);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "备份导入失败");
    } finally {
      setBusy(null);
    }
  }

  async function importWordlist(file: File | undefined) {
    if (!file) return;
    setBusy("wordlist");
    try {
      const collection = await store.importWordList(file);
      onToast(`已导入词表“${collection.name}”，共 ${collection.entryCount} 词`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "词表导入失败");
    } finally {
      setBusy(null);
      if (wordlistInputRef.current) wordlistInputRef.current.value = "";
    }
  }

  async function importDictionary(file: File | undefined) {
    if (!file) return;
    setBusy("dictionary");
    try {
      const dictionary = await store.importDictionary(file);
      onToast(`已导入词典“${dictionary.name}”`);
    } catch (error) {
      onToast(error instanceof Error ? error.message : "词典导入失败");
    } finally {
      setBusy(null);
      if (dictionaryInputRef.current) dictionaryInputRef.current.value = "";
    }
  }

  async function removeActiveCollection() {
    const collection = store.activeCollection!;
    if (
      !window.confirm(
        `删除词表“${collection.name}”及其在本机的学习进度和收藏？此操作无法撤销。`
      )
    ) {
      return;
    }
    setBusy("delete");
    try {
      await store.removeCollection(collection.id);
      onToast("词表及关联本地记录已删除");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "词表删除失败");
    } finally {
      setBusy(null);
    }
  }

  async function restoreDemo() {
    setBusy("demo");
    try {
      await store.restoreBuiltInDemo();
      onToast("内置示例词表与词典已恢复");
    } catch (error) {
      onToast(error instanceof Error ? error.message : "示例数据恢复失败");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="tab-scroll settings-page">
      <div className="content-stack settings-stack">
        <header className="settings-title">
          <div>
            <small>SHICI / OPEN</small>
            <h1>设置与资料库</h1>
          </div>
          <span>本地优先</span>
        </header>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <BookOpenText size={19} />
            <h2>每日计划</h2>
          </div>
          <div className="setting-row">
            <div>
              <strong>每日目标</strong>
              <small>到期复习优先，再补充新词</small>
            </div>
            <div className="stepper" aria-label="每日目标">
              <button
                type="button"
                onClick={() => void changeDailyGoal(-5)}
                disabled={store.settings.dailyGoal <= 5}
                aria-label="减少五个单词"
              >
                <ChevronLeft size={17} />
              </button>
              <b>{store.settings.dailyGoal} 词</b>
              <button
                type="button"
                onClick={() => void changeDailyGoal(5)}
                disabled={store.settings.dailyGoal >= 200}
                aria-label="增加五个单词"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <LibraryBig size={19} />
            <h2>词表与词典</h2>
          </div>
          <label className="select-field">
            <span>当前词表</span>
            <select
              value={store.settings.activeCollectionId}
              onChange={(event) =>
                void store
                  .chooseCollection(event.target.value)
                  .then(() => onToast("已切换词表"))
              }
            >
              {store.collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name} · {collection.entryCount} 词
                </option>
              ))}
            </select>
          </label>
          <p className="fine-print">
            {store.activeCollection?.description ||
              "词表负责要学哪些词，词典负责怎样解释这些词。"}
          </p>
          <div className="library-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => wordlistInputRef.current?.click()}
              disabled={busy !== null}
            >
              <Upload size={16} />
              {busy === "wordlist" ? "正在导入…" : "导入词表"}
            </button>
            <input
              ref={wordlistInputRef}
              className="visually-hidden"
              type="file"
              accept=".json,.csv,.tsv,.txt,application/json,text/csv,text/tab-separated-values,text/plain"
              tabIndex={-1}
              onChange={(event) =>
                void importWordlist(event.target.files?.[0])
              }
            />
            <a
              className="secondary-button"
              href="./demo/open-starter.wordlist.json"
              download
            >
              <Download size={16} />
              示例词表
            </a>
          </div>

          <div className="section-divider" />

          <label className="select-field">
            <span>当前词典</span>
            <select
              value={store.settings.activeDictionaryId ?? ""}
              onChange={(event) =>
                void store
                  .chooseDictionary(event.target.value || null)
                  .then(() => onToast("已切换词典"))
              }
            >
              <option value="">不使用完整词典</option>
              {store.dictionaries.map((dictionary) => (
                <option key={dictionary.id} value={dictionary.id}>
                  {dictionary.name} · {dictionary.entryCount.toLocaleString()} 条
                </option>
              ))}
            </select>
          </label>
          {activeDictionary ? (
            <p className="fine-print">
              {activeDictionary.description} · {activeDictionary.language} ·
              许可：{activeDictionary.license}
            </p>
          ) : (
            <p className="fine-print">
              未启用完整词典时，学习卡片仍会显示词表自带的基础释义。
            </p>
          )}
          <div className="library-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => dictionaryInputRef.current?.click()}
              disabled={busy !== null}
            >
              <Upload size={16} />
              {busy === "dictionary" ? "正在导入…" : "导入词典"}
            </button>
            <input
              ref={dictionaryInputRef}
              className="visually-hidden"
              type="file"
              accept=".json,.csv,.tsv,application/json,text/csv,text/tab-separated-values"
              tabIndex={-1}
              onChange={(event) =>
                void importDictionary(event.target.files?.[0])
              }
            />
            <a
              className="secondary-button"
              href="./demo/open-starter.dictionary.json"
              download
            >
              <Download size={16} />
              示例词典
            </a>
          </div>
          <div className="library-footer">
            <button
              className="text-button"
              type="button"
              onClick={() => void restoreDemo()}
              disabled={busy !== null}
            >
              <RotateCcw size={14} />
              恢复内置示例
            </button>
            {store.collections.length > 1 ? (
              <button
                className="danger-text-button"
                type="button"
                onClick={() => void removeActiveCollection()}
                disabled={busy !== null}
              >
                <Trash2 size={14} />
                删除当前词表
              </button>
            ) : null}
          </div>
        </section>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <Languages size={19} />
            <h2>复习节奏</h2>
          </div>
          <p className="fine-print">
            滑杆第 1–5 档对应下面五个间隔。默认值保留了私人和原生版本使用的
            30 / 14 / 7 / 3 / 1 天节奏；每一档都可以修改。
          </p>
          <div className="interval-editor">
            {intervalDraft.map((value, index) => (
              <label key={index}>
                <span>第 {index + 1} 档</span>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  inputMode="numeric"
                  value={value}
                  aria-label={`第 ${index + 1} 档复习间隔天数`}
                  onChange={(event) => {
                    const next = [...intervalDraft];
                    next[index] = event.target.value;
                    setIntervalDraft(next);
                  }}
                />
                <small>天</small>
              </label>
            ))}
          </div>
          <div className="inline-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setIntervalDraft(DEFAULT_REVIEW_INTERVALS.map(String));
                void store.updateSettings({
                  reviewIntervals: [...DEFAULT_REVIEW_INTERVALS]
                });
                onToast("复习间隔已恢复默认");
              }}
            >
              <RefreshCw size={15} />
              恢复默认
            </button>
            <button
              className="primary-button compact"
              type="button"
              onClick={() => void saveIntervals()}
            >
              保存间隔
            </button>
          </div>
          <div className="rule-list">
            <p>
              <b>0</b> 不再复习 · 已掌握
            </p>
            {store.settings.reviewIntervals.map((days, index) => (
              <p key={`${days}-${index}`}>
                <b>{index + 1}</b> {days === 1 ? "明天" : `${days} 天后`}复习
              </p>
            ))}
          </div>
        </section>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <Volume2 size={19} />
            <h2>发音</h2>
          </div>
          <label className="setting-row toggle-row">
            <span>
              <strong>进入新词时自动朗读</strong>
              <small>
                使用设备系统语音；开源演示不附带商业词典的真人录音
              </small>
            </span>
            <input
              type="checkbox"
              checked={store.settings.autoPronounce}
              onChange={(event) =>
                void store.updateSettings({
                  autoPronounce: event.target.checked
                })
              }
            />
            <i aria-hidden="true" />
          </label>
        </section>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <HardDrive size={19} />
            <h2>数据备份</h2>
          </div>
          <div className={`backup-health ${backupHealth.tone}`}>
            {backupHealth.tone === "good" ? (
              <ShieldCheck size={21} />
            ) : (
              <Database size={21} />
            )}
            <div>
              <strong>{backupHealth.title}</strong>
              <p>{backupHealth.message}</p>
            </div>
          </div>
          <div className="backup-actions">
            <button
              className="secondary-button wide"
              type="button"
              onClick={() => void exportBackupFile()}
              disabled={busy !== null}
            >
              <Download size={17} />
              {busy === "export" ? "正在打包…" : "导出完整备份"}
            </button>
            <button
              className="secondary-button wide"
              type="button"
              onClick={() => backupInputRef.current?.click()}
              disabled={busy !== null}
            >
              <Upload size={17} />
              {busy === "backup" ? "正在读取…" : "导入并合并备份"}
            </button>
            <input
              ref={backupInputRef}
              className="visually-hidden"
              type="file"
              accept="application/json,.json"
              tabIndex={-1}
              onChange={(event) => void readBackup(event.target.files?.[0])}
            />
          </div>
          <div className="setting-meta-lines">
            <p>
              <span>最近成功备份</span>
              <b>{formatDateTime(store.backupMeta?.lastBackupAt ?? null)}</b>
            </p>
            <p>
              <span>备份格式</span>
              <b>schemaVersion 2 · 含词表与词典</b>
            </p>
          </div>
          <p className="fine-print">
            备份包含词表、已导入词典、学习进度、收藏、笔记和设置。导入采用稳定
            ID 合并，不会删除本机已有记录；也兼容不含完整词表的旧版
            schemaVersion 1 学习记录。
          </p>
        </section>

        <section className="settings-card paper-card">
          <div className="section-heading">
            <Database size={19} />
            <h2>本机数据概况</h2>
          </div>
          <div className="stats-grid">
            <div>
              <b>{store.activeCollection!.entryCount.toLocaleString()}</b>
              <span>当前词表</span>
            </div>
            <div>
              <b>{progressValues.length.toLocaleString()}</b>
              <span>已学</span>
            </div>
            <div>
              <b>{masteredCount.toLocaleString()}</b>
              <span>已掌握</span>
            </div>
            <div>
              <b>{store.activeSnippets.length.toLocaleString()}</b>
              <span>收藏笔记</span>
            </div>
          </div>
          <div className="setting-meta-lines">
            <p>
              <span>词表数量</span>
              <b>{store.collections.length}</b>
            </p>
            <p>
              <span>词典数量</span>
              <b>{store.dictionaries.length}</b>
            </p>
            <p>
              <span>词表许可</span>
              <b>{store.activeCollection!.license}</b>
            </p>
            <p>
              <span>存储引擎</span>
              <b>IndexedDB · 本机</b>
            </p>
          </div>
          <p className="fine-print">
            学习记录不会自动上传。Safari 可能在长期不打开站点、存储空间不足或手动清除网站数据时回收
            IndexedDB，请定期保留 JSON 备份。
          </p>
        </section>

        <section className="settings-card paper-card install-card">
          <div className="section-heading">
            <Smartphone size={19} />
            <h2>安装到设备</h2>
          </div>
          <p>
            iPhone：用 Safari 打开本站 → 分享 → 添加到主屏幕。桌面 Chrome /
            Edge：点击地址栏旁的安装按钮。安装后可离线打开。
          </p>
        </section>

        <section className="settings-card paper-card about-card">
          <div className="section-heading">
            <BookOpen size={19} />
            <h2>关于拾词</h2>
          </div>
          <p>
            拾词 Shici 是一个词典驱动、复习节奏自主可控、跨平台的本地优先开源词汇学习工具。
            此开源演示不包含牛津词典、商业录音、私人考试词库或任何私人部署数据。
          </p>
          <div className="setting-meta-lines">
            <p>
              <span>应用版本</span>
              <b>Shici Open 0.1.0</b>
            </p>
            <p>
              <span>源码许可</span>
              <b>MIT</b>
            </p>
          </div>
          <a
            className="secondary-button wide"
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
          >
            <BookOpenText size={16} />
            查看源代码与许可
          </a>
        </section>
      </div>

      {pendingImport ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setPendingImport(null)}
        >
          <section
            className="dialog-card import-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="dialog-header">
              <div>
                <small>合并导入，不会删除本机已有记录</small>
                <h2 id="import-dialog-title">确认导入</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setPendingImport(null)}
                aria-label="关闭"
              >
                <X size={20} />
              </button>
            </header>

            <div className="import-summary">
              <p>
                <span>格式</span>
                <b>
                  {pendingImport.parsed.isLegacy
                    ? "旧版 schemaVersion 1"
                    : "Shici Open schemaVersion 2"}
                </b>
              </p>
              <p>
                <span>学习记录</span>
                <b>
                  {pendingImport.preview.progressInserted} 新增 ·{" "}
                  {pendingImport.preview.progressUpdated} 更新 ·{" "}
                  {pendingImport.preview.progressSkipped} 跳过
                </b>
              </p>
              <p>
                <span>收藏笔记</span>
                <b>
                  {pendingImport.preview.snippetsInserted} 新增 ·{" "}
                  {pendingImport.preview.snippetsUpdated} 更新 ·{" "}
                  {pendingImport.preview.snippetsSkipped} 跳过
                </b>
              </p>
              <p>
                <span>随备份资料</span>
                <b>
                  {pendingImport.preview.collectionsAdded} 个词表 ·{" "}
                  {pendingImport.preview.dictionariesAdded} 个词典
                </b>
              </p>
            </div>

            {pendingImport.preview.warnings.length > 0 ? (
              <div className="inline-notice warning">
                <strong>部分内容被跳过</strong>
                <span>{pendingImport.preview.warnings.join("；")}</span>
              </div>
            ) : null}

            <label className="setting-row toggle-row import-toggle">
              <span>
                <strong>同时导入学习设置</strong>
                <small>每日目标、自动发音、复习间隔与当前词表/词典</small>
              </span>
              <input
                type="checkbox"
                checked={pendingImport.importSettings}
                onChange={(event) =>
                  setPendingImport({
                    ...pendingImport,
                    importSettings: event.target.checked
                  })
                }
              />
              <i aria-hidden="true" />
            </label>

            <div className="dialog-actions">
              <button
                className="secondary-button"
                type="button"
                onClick={() => setPendingImport(null)}
              >
                取消
              </button>
              <button
                className="primary-button"
                type="button"
                disabled={busy === "backup"}
                onClick={() => void confirmBackupImport()}
              >
                <CheckCircle2 size={16} />
                确认合并导入
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function formatDateTime(timestamp: number | null): string {
  if (!timestamp) return "尚未记录";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

function getBackupHealth(
  meta: ShiciStore["backupMeta"],
  progressCount: number,
  snippetCount: number
): { tone: "good" | "warning"; title: string; message: string } {
  if (!meta) {
    return {
      tone: "warning",
      title: "还没有独立备份",
      message: `当前有 ${progressCount} 个学习词和 ${snippetCount} 条收藏/笔记。请导出 JSON，避免清理浏览器数据后丢失。`
    };
  }
  const days = (Date.now() - meta.lastBackupAt) / 86_400_000;
  if (days > 7) {
    return {
      tone: "warning",
      title: "备份已超过 7 天",
      message: `上次备份是 ${formatDateTime(meta.lastBackupAt)}，建议现在再导出一份。`
    };
  }
  if (
    progressCount !== meta.progressCount ||
    snippetCount !== meta.snippetCount
  ) {
    return {
      tone: "warning",
      title: "数据已有变化",
      message: `上次备份包含 ${meta.progressCount} 个学习词、${meta.snippetCount} 条收藏；当前是 ${progressCount} 个和 ${snippetCount} 条。`
    };
  }
  return {
    tone: "good",
    title: "备份状态良好",
    message: "最近一次备份与当前记录数量一致。重要操作前仍建议手动导出。"
  };
}
