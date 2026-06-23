import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { QuoteCard } from "./components/QuoteCard";
import { SettingsModal } from "./components/SettingsModal";
import { SermonForm } from "./components/SermonForm";
import { FilterModal, type Filters } from "./components/FilterModal";
import { ContextSheet } from "./components/ContextSheet";
import { type Quote } from "./lib/quotes";
import { fetchRandomFromAuthors } from "./lib/wikiquote";
import { fetchAuthorImage } from "./lib/authorImage";
import { buildCardMarkdown, buildFilename, type CardFields } from "./lib/template";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "./lib/categories";
import { computeAuthors, isFullRange } from "./lib/filter";
import { MIN_YEAR, NOW, TIME_PRESETS, formatYear } from "./lib/timescale";
import {
  isConfigured,
  loadConfig,
  saveConfig,
  sendCard,
  type WebhookConfig,
} from "./lib/webhook";

type Toast = { kind: "ok" | "err"; text: string } | null;

const FILTER_KEY = "quoter.filters";
const NO_FILTERS: Filters = {
  philosophy: false,
  literature: false,
  science: false,
  mysticism: false,
  criticalTheory: false,
};

interface FilterState {
  filters: Filters;
  intersect: boolean;
  minYear: number;
  maxYear: number;
}

function loadFilters(): FilterState {
  const fallback: FilterState = { filters: NO_FILTERS, intersect: false, minYear: MIN_YEAR, maxYear: NOW };
  try {
    const raw = localStorage.getItem(FILTER_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        filters: { ...NO_FILTERS, ...p.filters },
        intersect: Boolean(p.intersect),
        minYear: typeof p.minYear === "number" ? p.minYear : MIN_YEAR,
        maxYear: typeof p.maxYear === "number" ? p.maxYear : NOW,
      };
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

export function App() {
  const [config, setConfig] = useState<WebhookConfig>(loadConfig);
  const initial = useRef(loadFilters()).current;
  const [filters, setFilters] = useState<Filters>(initial.filters);
  const [intersect, setIntersect] = useState<boolean>(initial.intersect);
  const [minYear, setMinYear] = useState<number>(initial.minYear);
  const [maxYear, setMaxYear] = useState<number>(initial.maxYear);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [authorImage, setAuthorImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [bare, setBare] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selected = useMemo(() => CATEGORY_ORDER.filter((k) => filters[k]), [filters]);
  const activeAuthors = useMemo(
    () => computeAuthors(selected, intersect, minYear, maxYear),
    [selected, intersect, minYear, maxYear],
  );
  const noMatches = activeAuthors.length === 0;
  const anyModalOpen = showForm || showSettings || showFilter || showContext;

  useEffect(() => {
    localStorage.setItem(FILTER_KEY, JSON.stringify({ filters, intersect, minYear, maxYear }));
  }, [filters, intersect, minYear, maxYear]);

  const setTime = useCallback((lo: number, hi: number) => {
    setMinYear(lo);
    setMaxYear(hi);
  }, []);

  const flash = useCallback((t: Toast) => {
    setToast(t);
    if (t) window.setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 4000);
  }, []);

  const loadQuote = useCallback(async () => {
    abortRef.current?.abort();
    if (noMatches) {
      setQuote(null);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const q = await fetchRandomFromAuthors(activeAuthors, ctrl.signal);
      if (!ctrl.signal.aborted) setQuote(q);
    } catch {
      /* aborted */
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, [activeAuthors, noMatches]);

  // Loads on mount and whenever the active author set changes.
  useEffect(() => {
    loadQuote();
    return () => abortRef.current?.abort();
  }, [loadQuote]);

  // In glass style, fetch the author's portrait for the card background.
  useEffect(() => {
    setAuthorImage(null);
    if (config.uiStyle !== "glass" || !quote) return;
    const ctrl = new AbortController();
    fetchAuthorImage(quote.author, ctrl.signal)
      .then((url) => !ctrl.signal.aborted && setAuthorImage(url))
      .catch(() => {});
    return () => ctrl.abort();
  }, [quote, config.uiStyle]);

  const skip = useCallback(() => {
    if (anyModalOpen) return;
    loadQuote();
  }, [loadQuote, anyModalOpen]);

  const startSave = useCallback(() => {
    if (anyModalOpen || !quote) return;
    if (!isConfigured(config)) {
      flash({ kind: "err", text: "Add your Obsidian webhook URL first." });
      setShowSettings(true);
      return;
    }
    setShowForm(true);
  }, [config, flash, quote, anyModalOpen]);

  const openContext = useCallback(() => {
    if (anyModalOpen || !quote) return;
    setShowContext(true);
  }, [anyModalOpen, quote]);

  // Detect an upward swipe anywhere on the deck (the card itself only drags
  // horizontally), to open the context sheet.
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const onDeckPointerDown = (e: React.PointerEvent) => {
    swipeStart.current = { x: e.clientX, y: e.clientY };
  };
  const onDeckPointerUp = (e: React.PointerEvent) => {
    const s = swipeStart.current;
    swipeStart.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (dy < -55 && Math.abs(dy) > Math.abs(dx) * 1.3) openContext();
  };

  // Keyboard: ← skip, → save, ↑ context.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (anyModalOpen) return;
      if (e.key === "ArrowLeft") skip();
      else if (e.key === "ArrowRight") startSave();
      else if (e.key === "ArrowUp") openContext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skip, startSave, openContext, anyModalOpen]);

  async function handleSubmit(fields: CardFields) {
    if (!quote) return;
    setSaving(true);
    try {
      const markdown = buildCardMarkdown(quote, fields);
      const path = await sendCard(config, buildFilename(quote), markdown);
      setShowForm(false);
      flash({ kind: "ok", text: `Sent → ${path}` });
      loadQuote();
    } catch (err) {
      flash({ kind: "err", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setSaving(false);
    }
  }

  function handleSaveConfig(next: WebhookConfig) {
    setConfig(next);
    saveConfig(next);
    setShowSettings(false);
    flash({ kind: "ok", text: "Settings saved." });
  }

  const combiner = selected.length >= 2 ? (intersect ? " ∩ " : " ∪ ") : "";
  const catLabel = selected.length ? selected.map((k) => CATEGORY_LABELS[k]).join(combiner) : "All quotes";
  const fullRange = isFullRange(minYear, maxYear);
  const presetLabel = TIME_PRESETS.find((p) => p.start === minYear && p.end === maxYear)?.label;
  const timeLabel = fullRange ? "" : ` · ${presetLabel ?? `${formatYear(minYear)}–${formatYear(maxYear)}`}`;
  const filterLabel = `${catLabel}${timeLabel}`;

  const glassMode = config.uiStyle === "glass";

  return (
    <div className={`app ${glassMode ? "app--glass" : ""} ${bare ? "app--bare" : ""}`}>
      {glassMode && (
        <div
          className={`app-bg ${authorImage ? "" : "app-bg--empty"}`}
          style={
            authorImage
              ? {
                  backgroundImage: `linear-gradient(rgba(8,8,18,0.45), rgba(8,8,18,0.62)), url("${authorImage}")`,
                }
              : undefined
          }
        />
      )}
      <header className="app__header">
        <h1 className="app__title">Quoter</h1>
        <div className="app__actions">
          <button
            className={`iconbtn ${selected.length || !fullRange ? "iconbtn--active" : ""}`}
            onClick={() => setShowFilter(true)}
            aria-label="Filter by category"
            title="Filter by category"
          >
            ☰
          </button>
          <button
            className="iconbtn"
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
            title="Obsidian settings"
          >
            ⚙
          </button>
        </div>
      </header>

      <main className="deck" onPointerDown={onDeckPointerDown} onPointerUp={onDeckPointerUp}>
        {quote ? (
          <QuoteCard
            key={`${quote.author}:${quote.content}`}
            quote={quote}
            variant={config.uiStyle}
            onSwipeLeft={skip}
            onSwipeRight={startSave}
          />
        ) : (
          <div className="card card--empty">
            {noMatches
              ? "No authors match these filters. Widen the time range or change categories."
              : loading
                ? "Finding a quote…"
                : "No quote."}
          </div>
        )}
        {quote && (
          <button className="ctx-open" onClick={openContext} title="AI context (↑)" aria-label="AI context">
            ⌃ context
          </button>
        )}
      </main>

      <footer className="controls">
        <button className="round round--skip" onClick={skip} title="Skip (←)" aria-label="Skip">
          ✕
        </button>
        <button className="round round--save" onClick={startSave} title="Save (→)" aria-label="Save">
          ♥
        </button>
      </footer>

      <p className="hint">
        <button className="hint__filter" onClick={() => setShowFilter(true)}>
          {filterLabel}
        </button>
        {" · ← skip · → save · ↑ context"}
      </p>

      {toast && <div className={`toast toast--${toast.kind}`}>{toast.text}</div>}

      {showFilter && (
        <FilterModal
          filters={filters}
          intersect={intersect}
          minYear={minYear}
          maxYear={maxYear}
          onChangeFilters={setFilters}
          onChangeIntersect={setIntersect}
          onChangeTime={setTime}
          onClose={() => setShowFilter(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          config={config}
          onSave={handleSaveConfig}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showForm && quote && (
        <SermonForm
          quote={quote}
          saving={saving}
          onCancel={() => setShowForm(false)}
          onSubmit={handleSubmit}
        />
      )}

      {showContext && quote && (
        <ContextSheet
          quote={quote}
          apiKey={config.geminiKey}
          model={config.geminiModel}
          onClose={() => setShowContext(false)}
          onNeedKey={() => {
            setShowContext(false);
            setShowSettings(true);
          }}
        />
      )}

      <button
        className="ghost-toggle"
        onClick={() => setBare((v) => !v)}
        title={bare ? "Show interface" : "Hide interface (for screenshots)"}
        aria-label={bare ? "Show interface" : "Hide interface for screenshots"}
      />
    </div>
  );
}
