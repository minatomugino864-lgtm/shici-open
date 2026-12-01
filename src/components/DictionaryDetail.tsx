import { useEffect, useRef, useState } from "react";
import {
  BookOpenText,
  Bookmark,
  LoaderCircle,
  RotateCcw,
  SquarePen,
  Volume2
} from "lucide-react";
import {
  activeDictionary,
  loadDictionaryEntry,
  speakWord
} from "../core/dictionary";
import { nextReviewLabel } from "../core/review";
import type {
  DictionaryEntry,
  SavedSnippet,
  WordEntry
} from "../core/types";
import type { ShiciStore } from "../core/use-shici-store";
import { SnippetEditor, type SnippetDraft } from "./SnippetEditor";

export function DictionaryDetail({
  entry,
  store,
  onSave
}: {
  entry: WordEntry;
  store: ShiciStore;
  onSave: (snippet: SavedSnippet) => void | Promise<void>;
}) {
  const [dictionaryEntry, setDictionaryEntry] =
    useState<DictionaryEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedText, setSelectedText] = useState("");
  const [draft, setDraft] = useState<SnippetDraft | null>(null);
  const contentRef = useRef<HTMLElement>(null);
  const dictionary = activeDictionary(
    store.dictionaries,
    store.settings.activeDictionaryId
  );
  const progress = store.progress[entry.id];

  useEffect(() => {
    let active = true;
    setDictionaryEntry(null);
    setLoadError(null);
    setIsLoading(true);
    loadDictionaryEntry(store.settings.activeDictionaryId, entry.dictionaryWord)
      .then((result) => {
        if (active) setDictionaryEntry(result);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "本地词典读取失败"
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entry.dictionaryWord, store.settings.activeDictionaryId]);

  function captureSelection() {
    const container = contentRef.current;
    const selection = window.getSelection();
    if (!container || !selection || selection.isCollapsed) {
      setSelectedText("");
      return;
    }
    if (
      !selection.anchorNode ||
      !container.contains(selection.anchorNode)
    ) {
      setSelectedText("");
      return;
    }
    setSelectedText(selection.toString().trim());
  }

  function openDraft(
    suggestedKind: SavedSnippet["kind"],
    content: string
  ) {
    setDraft({
      sourceWordId: entry.id,
      sourceWord: entry.word,
      collectionId: entry.collectionId,
      suggestedKind,
      content
    });
  }

  return (
    <section
      className="dictionary-card paper-card"
      ref={contentRef}
      onMouseUp={captureSelection}
      onTouchEnd={() => window.setTimeout(captureSelection, 40)}
    >
      <header className="word-header">
        <div>
          <span className="eyebrow">
            {dictionary ? dictionary.name : "词表释义"}
          </span>
          <h2>{entry.word}</h2>
          <p className="phonetic">
            {dictionaryEntry?.phonetic || entry.phonetic || "无音标"}
          </p>
        </div>
        <div className="word-actions">
          <button
            className="outline-icon-button"
            type="button"
            onClick={() => speakWord(entry.word)}
            aria-label={`朗读 ${entry.word}`}
          >
            <Volume2 size={19} />
          </button>
          <button
            className="outline-icon-button"
            type="button"
            onClick={() => openDraft("word", entry.word)}
            aria-label={`收藏单词 ${entry.word}`}
          >
            <Bookmark size={18} />
          </button>
        </div>
      </header>

      {progress ? (
        <div className="word-progress-strip">
          <span>
            <BookOpenText size={14} />
            {progress.lastRating === "mastered"
              ? "已标记掌握"
              : nextReviewLabel(progress)}
          </span>
          {progress.lastRating === "mastered" ? (
            <button
              type="button"
              onClick={() => store.restoreProgress(entry, null)}
            >
              <RotateCcw size={13} />
              重新学习
            </button>
          ) : null}
        </div>
      ) : null}

      {isLoading ? (
        <div className="dictionary-loading">
          <LoaderCircle className="spin" size={22} />
          正在读取本地词典…
        </div>
      ) : null}

      {loadError ? (
        <div className="inline-notice warning">
          <strong>词典条目暂时无法读取</strong>
          <span>{loadError}</span>
        </div>
      ) : null}

      {dictionaryEntry ? (
        <DictionaryBody
          entry={dictionaryEntry}
          onSpeak={speakWord}
          onSaveExample={(english) => openDraft("example", english)}
          onSavePhrase={(phrase) => openDraft("phrase", phrase)}
        />
      ) : !isLoading ? (
        <div className="fallback-definition">
          <span className="eyebrow">词表基础释义</span>
          <p>{entry.primaryMeaning}</p>
          <small>
            {dictionary
              ? `当前词典没有收录“${entry.word}”，但学习功能仍可正常使用。`
              : "尚未启用词典；可在设置中导入或切换词典。"}
          </small>
        </div>
      ) : null}

      {selectedText ? (
        <button
          className="selection-save"
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            openDraft("note", selectedText);
            setSelectedText("");
          }}
        >
          收藏所选内容
        </button>
      ) : null}

      <button
        className="secondary-button wide"
        type="button"
        onClick={() => openDraft("note", "")}
      >
        <SquarePen size={17} />
        添加笔记或摘录
      </button>
      <p className="dictionary-hint">
        长按选择正文可保存摘录。导入词典的 HTML 会先经过白名单清洗，不执行脚本或自动加载外部图片。
      </p>

      {dictionary?.license ? (
        <p className="license-line">词典许可：{dictionary.license}</p>
      ) : null}

      {draft ? (
        <SnippetEditor
          draft={draft}
          onClose={() => setDraft(null)}
          onSave={onSave}
        />
      ) : null}
    </section>
  );
}

function DictionaryBody({
  entry,
  onSpeak,
  onSaveExample,
  onSavePhrase
}: {
  entry: DictionaryEntry;
  onSpeak: (word: string) => void;
  onSaveExample: (text: string) => void;
  onSavePhrase: (text: string) => void;
}) {
  return (
    <div className="dictionary-body">
      {entry.translations?.length ? (
        <div className="translation-summary">
          {entry.translations.map((translation) => (
            <p key={translation}>{translation}</p>
          ))}
        </div>
      ) : null}

      {entry.senses?.length ? (
        <div className="sense-list">
          {entry.senses.map((sense, senseIndex) => (
            <section
              className="dictionary-sense"
              key={`${sense.partOfSpeech}-${senseIndex}`}
            >
              <div className="sense-heading">
                <span>{sense.partOfSpeech || "释义"}</span>
                <b>{String(senseIndex + 1).padStart(2, "0")}</b>
              </div>
              {sense.definition ? (
                <p className="english-definition">{sense.definition}</p>
              ) : null}
              {sense.translation ? (
                <p className="sense-translation">{sense.translation}</p>
              ) : null}
              {sense.examples.map((example) => (
                <div className="dictionary-example" key={example.english}>
                  <p>{example.english}</p>
                  {example.chinese ? <small>{example.chinese}</small> : null}
                  <button
                    type="button"
                    onClick={() => {
                      onSpeak(example.english);
                      onSaveExample(example.english);
                    }}
                  >
                    <Volume2 size={13} />
                    朗读并收藏
                  </button>
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : null}

      {entry.phrases?.length ? (
        <section className="dictionary-subsection">
          <h3>短语与搭配</h3>
          {entry.phrases.map((phrase) => (
            <button
              type="button"
              className="phrase-row"
              key={phrase.phrase}
              onClick={() => onSavePhrase(phrase.phrase)}
            >
              <strong>{phrase.phrase}</strong>
              <span>{phrase.meaning}</span>
            </button>
          ))}
        </section>
      ) : null}

      {entry.forms?.length ? (
        <section className="dictionary-subsection">
          <h3>词形</h3>
          <div className="chip-list">
            {entry.forms.map((form) => (
              <span key={form}>{form}</span>
            ))}
          </div>
        </section>
      ) : null}

      {entry.usageNote ? (
        <section className="usage-note">
          <h3>用法提示</h3>
          <p>{entry.usageNote}</p>
        </section>
      ) : null}

      {entry.html ? (
        <section className="imported-html">
          <h3>词典正文</h3>
          <div
            className="dictionary-html"
            onClick={(event) => {
              const anchor = (event.target as HTMLElement).closest("a");
              if (anchor) event.preventDefault();
            }}
            dangerouslySetInnerHTML={{ __html: entry.html }}
          />
        </section>
      ) : null}
    </div>
  );
}
