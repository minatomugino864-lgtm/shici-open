import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  FileText,
  Filter,
  NotebookPen,
  Quote,
  Trash2,
  X
} from "lucide-react";
import type { SavedKind, SavedSnippet } from "../core/types";
import { SnippetEditor } from "./SnippetEditor";

type SavedFilter = "all" | SavedKind;

const FILTERS: Array<{ value: SavedFilter; label: string }> = [
  { value: "all", label: "全部" },
  { value: "word", label: "单词" },
  { value: "phrase", label: "短语" },
  { value: "example", label: "例句" },
  { value: "note", label: "笔记" }
];

const KIND_META: Record<
  SavedKind,
  { label: string; icon: typeof Bookmark }
> = {
  word: { label: "单词", icon: Bookmark },
  phrase: { label: "短语", icon: Quote },
  example: { label: "例句", icon: FileText },
  note: { label: "笔记", icon: NotebookPen }
};

export function SavedView({
  items,
  filterRequest,
  onSave,
  onDelete,
  onOpenFilters
}: {
  items: SavedSnippet[];
  filterRequest: number;
  onSave: (snippet: SavedSnippet) => void | Promise<void>;
  onDelete: (snippetId: string) => void;
  onOpenFilters: () => void;
}) {
  const [filter, setFilter] = useState<SavedFilter>("all");
  const [isShowingFilters, setIsShowingFilters] = useState(false);
  const [editingItem, setEditingItem] = useState<SavedSnippet | null>(null);
  const [swipedItemId, setSwipedItemId] = useState<string | null>(null);
  const touchStartRef = useRef<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (filterRequest > 0) setIsShowingFilters(true);
  }, [filterRequest]);

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.kind === filter);
  const filterLabel =
    FILTERS.find((item) => item.value === filter)?.label ?? "全部";

  return (
    <div className="tab-scroll saved-page">
      <div className="content-stack saved-stack">
        <header className="saved-heading">
          <div>
            <p>收藏与笔记</p>
            <strong>
              {filterLabel} · {visibleItems.length}
            </strong>
          </div>
          <button
            className="outline-icon-button"
            type="button"
            onClick={onOpenFilters}
            aria-label="筛选收藏"
          >
            <Filter size={18} />
          </button>
        </header>

        {visibleItems.length === 0 ? (
          <section className="empty-state paper-card">
            <Bookmark size={50} />
            <h1>还没有{filter === "all" ? "收藏" : filterLabel}</h1>
            <p>答题后的词典页可以收藏单词、短语、例句、选中文字和笔记。</p>
          </section>
        ) : (
          <div className="saved-list">
            {visibleItems.map((item) => {
              const meta = KIND_META[item.kind];
              const Icon = meta.icon;
              const isSwiped = swipedItemId === item.id;
              return (
                <div
                  key={item.id}
                  className={`saved-row-wrap ${isSwiped ? "swiped" : ""}`}
                  onTouchStart={(event) => {
                    const touch = event.touches[0];
                    touchStartRef.current = {
                      id: item.id,
                      x: touch.clientX,
                      y: touch.clientY
                    };
                  }}
                  onTouchEnd={(event) => {
                    const start = touchStartRef.current;
                    touchStartRef.current = null;
                    if (!start || start.id !== item.id) return;
                    const touch = event.changedTouches[0];
                    const deltaX = touch.clientX - start.x;
                    const deltaY = touch.clientY - start.y;
                    if (
                      Math.abs(deltaX) > 44 &&
                      Math.abs(deltaX) > Math.abs(deltaY)
                    ) {
                      setSwipedItemId(deltaX < 0 ? item.id : null);
                    }
                  }}
                >
                  <button
                    className="saved-delete-action"
                    type="button"
                    onClick={() => {
                      onDelete(item.id);
                      setSwipedItemId(null);
                    }}
                  >
                    <Trash2 size={19} />
                    删除
                  </button>
                  <button
                    type="button"
                    className="saved-item paper-card"
                    onClick={() => {
                      if (isSwiped) setSwipedItemId(null);
                      else setEditingItem(item);
                    }}
                  >
                    <span className="saved-kind-icon">
                      <Icon size={17} />
                    </span>
                    <span className="saved-item-copy">
                      <span className="saved-item-meta">
                        <b>{meta.label}</b>
                        <small>来自 {item.sourceWord}</small>
                      </span>
                      <span className="saved-item-content">{item.content}</span>
                      {item.note ? (
                        <span className="saved-item-note">
                          <NotebookPen size={13} />
                          {item.note}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isShowingFilters ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={() => setIsShowingFilters(false)}
        >
          <section
            className="dialog-card filter-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="filter-dialog-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="dialog-header">
              <div>
                <small>再次点击底部“收藏”也可以打开这里</small>
                <h2 id="filter-dialog-title">筛选收藏</h2>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setIsShowingFilters(false)}
                aria-label="关闭"
              >
                <X size={20} />
              </button>
            </header>
            <div className="filter-options">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={filter === item.value ? "active" : ""}
                  onClick={() => {
                    setFilter(item.value);
                    setIsShowingFilters(false);
                  }}
                >
                  <span>{item.label}</span>
                  <small>
                    {item.value === "all"
                      ? items.length
                      : items.filter((saved) => saved.kind === item.value)
                          .length}
                  </small>
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {editingItem ? (
        <SnippetEditor
          existing={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={onSave}
          onDelete={onDelete}
        />
      ) : null}
    </div>
  );
}
