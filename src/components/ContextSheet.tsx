import { useEffect, useState } from "react";
import type { Quote } from "../lib/quotes";
import { fetchQuoteContext, hasGeminiKey, type QuoteContext } from "../lib/gemini";

interface Props {
  quote: Quote;
  apiKey: string;
  model: string;
  onClose: () => void;
  onNeedKey: () => void;
}

export function ContextSheet({ quote, apiKey, model, onClose, onNeedKey }: Props) {
  const [ctx, setCtx] = useState<QuoteContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hasGeminiKey(apiKey)) return;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetchQuoteContext(quote, apiKey, model, ctrl.signal)
      .then((c) => !ctrl.signal.aborted && setCtx(c))
      .catch((e) => !ctrl.signal.aborted && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [quote, apiKey, model]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "ArrowDown") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet__backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <button className="sheet__grip" onClick={onClose} aria-label="Close context">
          ﹀
        </button>

        <blockquote className="sheet__quote">“{quote.content}”</blockquote>
        <p className="sheet__author">— {quote.author}</p>

        {!hasGeminiKey(apiKey) ? (
          <div className="sheet__msg">
            <p>Add a Google Gemini API key to see AI context for each quote.</p>
            <button className="btn btn--primary" onClick={onNeedKey}>
              Add key in Settings
            </button>
          </div>
        ) : loading ? (
          <div className="sheet__msg">Asking Gemini…</div>
        ) : error ? (
          <div className="sheet__msg sheet__msg--err">{error}</div>
        ) : ctx ? (
          <div className="sheet__body">
            <section>
              <h3>The author</h3>
              <p>{ctx.bio}</p>
            </section>
            <section>
              <h3>The source</h3>
              <p>{ctx.synopsis}</p>
            </section>
            <section>
              <h3>In context</h3>
              <p>{ctx.localContext}</p>
            </section>
            <p className="sheet__disclaimer">AI-generated · {model} · may be imperfect</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
