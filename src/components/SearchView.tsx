import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpenText,
  FileText,
  Search,
  TextSearch,
  Volume2,
  X
} from "lucide-react";
import { searchEntries, speakWord } from "../core/dictionary";
import { nextReviewLabel } from "../core/review";
import type { SavedSnippet, WordEntry } from "../core/types";
import type { ShiciStore } from "../core/use-shici-store";
import { DictionaryDetail } from "./DictionaryDetail";

export function SearchView({
  store,
  onSaveSnippet
}: {
  store: ShiciStore;
  onSaveSnippet: (snippet: SavedSnippet) => void | Promise<void>;
}) {
  const entries = store.activeCollection!.entries;
  const [query, setQuery] = useState("");
  const [selectedEntry, setSelectedEntry] = useState<WordEntry | null>(null);
  const normalizedQuery = query.trim();
  const results = useMemo(
    () => searchEntries(entries, normalizedQuery),
    [entries, normalizedQuery]
  );
  const dictionary = store.dictionaries.find(
    (item) => item.id === store.settings.activeDictionaryId
  );

  if (selectedEntry) {
    const progress = store.progress[selectedEntry.id];
    return (
      <div className="tab-scroll detail-page">
        <div className="page-toolbar">
          <button
            className="toolbar-back"
            type="button"
            onClick={() => setSelectedEntry(null)}
          >
            <ArrowLeft size={18} />
            搜索结果
          </button>
          <span>{selectedEntry.word}</span>
        </div>
        <div className="content-stack">
          <section className="search-overview paper-card">
            <button
              className="study-word"
              type="button"
              onClick={() => speakWord(selectedEntry.word)}
              aria-label={`朗读 ${selectedEntry.word}`}
            >
              <span>{selectedEntry.word}</span>
              <Volume2 size={19} />
            </button>
            {selectedEntry.phonetic ? (
              <p className="phonetic">{selectedEntry.phonetic}</p>
            ) : null}
            <p className="search-primary-meaning">
              {selectedEntry.primaryMeaning}
            </p>
            {progress ? (
              <div className="search-review-row">
                <span>
                  {nextReviewLabel(progress)} · {progress.correctCount} 对 /{" "}
                  {progress.incorrectCount} 错
                </span>
                {progress.lastRating === "mastered" ? (
                  <button
                    type="button"
                    onClick={() =>
                      store.restoreProgress(selectedEntry, null)
                    }
                  >
                    重新学习
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
          <DictionaryDetail
            entry={selectedEntry}
            store={store}
            onSave={onSaveSnippet}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="tab-scroll search-page">
      <div className="content-stack search-stack">
        <label className="search-field">
          <Search size={19} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索单词、释义或音标"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            type="search"
            aria-label="搜索单词"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="清空搜索"
            >
              <X size={18} />
            </button>
          ) : null}
        </label>

        {!normalizedQuery ? (
          <section className="search-placeholder paper-card">
            <Search size={50} />
            <h1>查一个单词</h1>
            <p>
              从当前词表的 {entries.length.toLocaleString("zh-CN")}{" "}
              个词条中检索。词典正文与学习进度都保存在这台设备。
            </p>
            <span className="source-pill">
              {dictionary ? `当前词典：${dictionary.name}` : "未启用词典"}
            </span>
          </section>
        ) : results.length === 0 ? (
          <section className="search-placeholder paper-card no-results">
            <TextSearch size={50} />
            <h1>没找到 “{normalizedQuery}”</h1>
            <p>可以试试单词原形，或输入释义、音标中的片段。</p>
          </section>
        ) : (
          <section className="search-results" aria-live="polite">
            <p className="results-heading">找到 {results.length} 个结果</p>
            <div className="result-list">
              {results.map((entry) => {
                const isExactMatch =
                  entry.word.toLocaleLowerCase() ===
                  normalizedQuery.toLocaleLowerCase();
                const progress = store.progress[entry.id];
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`search-result-row paper-card ${
                      isExactMatch ? "exact" : ""
                    }`}
                    onClick={() => setSelectedEntry(entry)}
                  >
                    <span
                      className={`result-icon ${isExactMatch ? "exact" : ""}`}
                    >
                      {isExactMatch ? (
                        <Search size={17} />
                      ) : (
                        <TextSearch size={17} />
                      )}
                    </span>
                    <span className="result-copy-block">
                      <span className="result-word-line">
                        <strong>{entry.word}</strong>
                        {entry.phonetic ? (
                          <small className="phonetic">{entry.phonetic}</small>
                        ) : null}
                      </span>
                      <span className="result-meaning">
                        {entry.primaryMeaning}
                      </span>
                      <span className="result-badges">
                        <span>
                          {dictionary ? (
                            <BookOpenText size={13} />
                          ) : (
                            <FileText size={13} />
                          )}
                          {dictionary ? dictionary.name : "词表释义"}
                        </span>
                        {progress?.lastRating === "mastered" ? (
                          <span>已掌握</span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
