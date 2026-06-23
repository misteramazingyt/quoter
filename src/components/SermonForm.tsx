import { useState } from "react";
import type { Quote } from "../lib/quotes";
import type { CardFields } from "../lib/template";

interface Props {
  quote: Quote;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (fields: CardFields) => void;
}

export function SermonForm({ quote, saving, onCancel, onSubmit }: Props) {
  const [fields, setFields] = useState<CardFields>({});

  function update<K extends keyof CardFields>(key: K, value: string) {
    setFields((f) => ({ ...f, [key]: value }));
  }

  return (
    <div className="modal__backdrop" onClick={saving ? undefined : onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Save sermon card</h2>
        <blockquote className="form__quote">“{quote.content}” — {quote.author}</blockquote>
        <p className="modal__hint">
          Fill the key fields now if you like — anything left blank stays a
          bracketed placeholder you can finish in Obsidian.
        </p>

        <label className="field">
          <span>Why this matters now <em>(pressure)</em></span>
          <textarea
            rows={2}
            value={fields.pressure ?? ""}
            onChange={(e) => update("pressure", e.target.value)}
            placeholder="[pressure]"
          />
        </label>

        <label className="field">
          <span>Big idea <em>(one sentence)</em></span>
          <textarea
            rows={2}
            value={fields.bigIdea ?? ""}
            onChange={(e) => update("bigIdea", e.target.value)}
            placeholder="[one sentence]"
          />
        </label>

        <label className="field">
          <span>Repeatable phrase <em>(optional)</em></span>
          <input
            value={fields.repeatablePhrase ?? ""}
            onChange={(e) => update("repeatablePhrase", e.target.value)}
            placeholder="[key phrase]"
          />
        </label>

        <label className="field">
          <span>Final line <em>(optional)</em></span>
          <input
            value={fields.finalLine ?? ""}
            onChange={(e) => update("finalLine", e.target.value)}
            placeholder="[closing sentence]"
          />
        </label>

        <div className="modal__actions">
          <span className="spacer" />
          <button className="btn btn--ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn--primary" onClick={() => onSubmit(fields)} disabled={saving}>
            {saving ? "Saving…" : "Save to vault"}
          </button>
        </div>
      </div>
    </div>
  );
}
