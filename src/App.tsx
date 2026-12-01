import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bookmark,
  Download,
  HardDrive,
  RefreshCw,
  Search,
  Settings,
  WifiOff
} from "lucide-react";
import { useShiciStore } from "./core/use-shici-store";
import type { SavedSnippet } from "./core/types";
import { SavedView } from "./components/SavedView";
import { SearchView } from "./components/SearchView";
import { SettingsView } from "./components/SettingsView";
import { StudyView } from "./components/StudyView";

type AppTab = "study" | "saved" | "search" | "settings";

const TABS: Array<{
  id: AppTab;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: "study", label: "学习", icon: BookOpen },
  { id: "saved", label: "收藏", icon: Bookmark },
  { id: "search", label: "搜索", icon: Search },
  { id: "settings", label: "设置", icon: Settings }
];

export default function App() {
  const store = useShiciStore();
  const [activeTab, setActiveTab] = useState<AppTab>("study");
  const [savedFilterRequest, setSavedFilterRequest] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    const online = () => setIsOffline(false);
    const offline = () => setIsOffline(true);
    const ready = () =>
      showToast("离线缓存已准备好，可以断网继续学习");
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    window.addEventListener("shici:offline-ready", ready);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("shici:offline-ready", ready);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [showToast]);

  const chooseTab = (nextTab: AppTab) => {
    if (nextTab === "saved" && activeTab === "saved") {
      setSavedFilterRequest((value) => value + 1);
    }
    setActiveTab(nextTab);
  };

  const saveDeduplicatedSnippet = async (snippet: SavedSnippet) => {
    const duplicate = store.activeSnippets.find(
      (item) =>
        item.id !== snippet.id &&
        item.sourceWordId === snippet.sourceWordId &&
        item.kind === snippet.kind &&
        item.content.trim() === snippet.content.trim()
    );
    await store.saveSnippet(
      duplicate
        ? {
            ...duplicate,
            note: snippet.note,
            updatedAt: snippet.updatedAt
          }
        : snippet
    );
    showToast(duplicate ? "已更新收藏备注" : "已保存到收藏");
  };

  if (!store.isReady) {
    return (
      <main className="app-loading">
        <div className="paper-background" aria-hidden="true" />
        <div className="loading-card">
          <span className="loading-orbit" />
          <h1>拾词</h1>
          <p>正在打开你的本地词库…</p>
        </div>
      </main>
    );
  }

  if (store.startupError || !store.activeCollection) {
    return (
      <main className="app-loading">
        <div className="paper-background" aria-hidden="true" />
        <section className="loading-card error-card">
          <HardDrive size={44} />
          <h1>本地数据无法读取</h1>
          <p>{store.startupError || "没有可用的词表。"}</p>
          <button
            className="primary-button"
            type="button"
            onClick={() => void store.reload()}
          >
            <RefreshCw size={17} />
            重试
          </button>
          <a className="text-link" href="./">
            <Download size={15} />
            返回应用首页
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="app-root">
      <div className="paper-background" aria-hidden="true" />
      <div className="app-frame">
        {isOffline ? (
          <div className="connection-banner" role="status">
            <WifiOff size={14} />
            <span>当前离线。学习与编辑仍会保存到这台设备。</span>
          </div>
        ) : null}

        <section
          className="tab-panel"
          hidden={activeTab !== "study"}
          aria-label="学习"
        >
          <StudyView
            key={store.activeCollection.id}
            store={store}
            onToast={showToast}
          />
        </section>

        <section
          className="tab-panel"
          hidden={activeTab !== "saved"}
          aria-label="收藏"
        >
          <SavedView
            items={store.activeSnippets}
            filterRequest={savedFilterRequest}
            onSave={saveDeduplicatedSnippet}
            onDelete={(id) => {
              void store.deleteSnippet(id);
              showToast("已删除收藏");
            }}
            onOpenFilters={() => setSavedFilterRequest((value) => value + 1)}
          />
        </section>

        <section
          className="tab-panel"
          hidden={activeTab !== "search"}
          aria-label="搜索"
        >
          <SearchView
            store={store}
            onSaveSnippet={saveDeduplicatedSnippet}
          />
        </section>

        <section
          className="tab-panel"
          hidden={activeTab !== "settings"}
          aria-label="设置"
        >
          <SettingsView store={store} onToast={showToast} />
        </section>

        <nav className="tab-bar" aria-label="主导航">
          {TABS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={isActive ? "active" : ""}
                onClick={() => chooseTab(item.id)}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={22} strokeWidth={2.2} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {toast ? (
          <div className="app-toast" role="status" aria-live="polite">
            {toast}
          </div>
        ) : null}
      </div>
    </main>
  );
}
