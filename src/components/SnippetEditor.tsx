import { useEffect, useState } from "react";
import { Bookmark, FileText, Quote, Trash2, X } from "lucide-react";
import type { SavedKind, SavedSnippet } from "../core/types";

const KINDS: Array<{
  value: SavedKind;
  label: string;
  icon: typeof Bookmark;
}> = [
  { value: "word", label: "单词", icon: Bookmark },
  { value: "phrase", label: "短语", icon: Quote },
  { value: "example", label: "例句", icon: FileText },
  { value: "note", label: "笔记", icon: FileText }
];

export type SnippetDraft = {
  sourceWordId: string;
  sourceWord: string;
  collectionId: string;
  suggestedKind: SavedKind;
  content: string;
};

export function SnippetEditor({
  draft,
  existing,
  onClose,
  onSave,
  onDelete
}: {
  draft?: SnippetDraft;
  existing?: SavedSnippet;
  onClose: () => void;
  onSave: (snippet: SavedSnippet) => void | Promise<void>;
  onDelete?: (snippetId: string) => void;
}) {
  const [kind, setKind] = useState<SavedKind>(
    existing?.kind ?? draft?.suggestedKind ?? "note"
  );
  const [content, setContent] = useState(
    existing?.content ?? draft?.content ?? ""
  );
  const [note, setNote] = useState(existing?.note ?? "");

  useEffect(() => {
    setKind(existing?.kind ?? draft?.suggestedKind ?? "note");
    setContent(existing?.content ?? draft?.content ?? "");
    setNote(existing?.note ?? "");
  }, [draft, existing]);

  const sourceWordId = existing?.sourceWordId ?? draft?.sourceWordId ?? "";
  const sourceWord = existing?.sourceWord ?? draft?.sourceWord ?? "";
  const collectionId =
    existing?.collectionId ?? draft?.collectionId ?? "";
  const canSave = content.trim().length > 0 && collectionId;

  async function save() {
    if (!canSave) return;
    const now = Date.now();
    await onSave({
      id: existing?.id ?? crypto.randomUUID(),
      collectionId,
      sourceWordId,
      sourceWord,
      kind,
      content: content.trim(),
      note: note.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null
    });
    onClose();
  }

  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="snippet-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="snippet-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="sheet-header">
          <div>
            <span className="eyebrow">来自 {sourceWord || "词表"}</span>
            <h2 id="snippet-editor-title">
              {existing
                ? "编辑收藏"
                : `保存${KINDS.find((item) => item.value === kind)?.label}`}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="关闭"
          >
            <X size={20} />
          </button>
        </header>

        <div className="sheet-body">
          <div className="segmented" aria-label="收藏类型">
            {KINDS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.value}
                  type="button"
                  className={kind === item.value ? "active" : ""}
                  onClick={() => setKind(item.value)}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <label className="field">
            <span>{kind === "note" ? "笔记内容" : "收藏内容"}</span>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={kind === "note" ? 6 : 4}
              placeholder={
                kind === "note" ? "写下记忆点、辨析或摘录…" : "收藏的文本"
              }
            />
          </label>

          <label className="field">
            <span>补充备注（可选）</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              placeholder="联想到什么，或想怎样复习它？"
            />
          </label>
        </div>

        <footer className="sheet-footer">
          {existing && onDelete ? (
            <button
              className="danger-button"
              type="button"
              onClick={() => {
                onDelete(existing.id);
                onClose();
              }}
            >
              <Trash2 size={16} />
              删除
            </button>
          ) : (
            <span />
          )}
          <div className="sheet-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={onClose}
            >
              取消
            </button>
            <button
              className="primary-button compact"
              type="button"
              disabled={!canSave}
              onClick={() => void save()}
            >
              保存
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
