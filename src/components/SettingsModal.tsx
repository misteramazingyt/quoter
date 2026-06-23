import { useState } from "react";
import { type WebhookConfig, isConfigured, sendTest } from "../lib/webhook";

interface Props {
  config: WebhookConfig;
  onSave: (config: WebhookConfig) => void;
  onClose: () => void;
}

export function SettingsModal({ config, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<WebhookConfig>(config);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function runTest() {
    if (!isConfigured(draft)) {
      setResult({ ok: false, message: "Enter a valid webhook URL first." });
      return;
    }
    setTesting(true);
    try {
      const path = await sendTest(draft);
      setResult({
        ok: true,
        message: `Test ping sent → ${path}. Check that file appeared in Obsidian — if not, re-check the webhook URL and that the plugin is connected.`,
      });
    } catch (err) {
      setResult({ ok: false, message: err instanceof Error ? err.message : String(err) });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="modal__backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>

        <h3 className="modal__sub">Card style</h3>
        <div className="chips">
          <button
            className={`chip ${draft.uiStyle === "card" ? "chip--on" : ""}`}
            onClick={() => setDraft({ ...draft, uiStyle: "card" })}
          >
            Card
          </button>
          <button
            className={`chip ${draft.uiStyle === "glass" ? "chip--on" : ""}`}
            onClick={() => setDraft({ ...draft, uiStyle: "glass" })}
          >
            Glass (author photo)
          </button>
        </div>

        <h3 className="modal__sub">Obsidian Webhooks</h3>
        <p className="modal__hint">
          Cards are POSTed to the Obsidian Webhooks relay, which writes each one
          to its own file under the folder below (the relay's <code>path</code>{" "}
          param is set per card). Get your URL from{" "}
          <a href="https://obsidian-buffer.web.app" target="_blank" rel="noreferrer">
            obsidian-buffer.web.app
          </a>{" "}
          — the token is part of the URL, so keep it private. It's stored only in
          this browser.
        </p>

        <label className="field">
          <span>Webhook URL</span>
          <input
            type="password"
            value={draft.webhookUrl}
            onChange={(e) => {
              setDraft({ ...draft, webhookUrl: e.target.value });
              setResult(null);
            }}
            placeholder="https://…cloudfunctions.net/webhook/…?path=…"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span>Vault folder</span>
          <input
            value={draft.folder}
            onChange={(e) => {
              setDraft({ ...draft, folder: e.target.value });
              setResult(null);
            }}
            placeholder="Inbox/quotes"
            spellCheck={false}
          />
        </label>

        <label className="field">
          <span>
            Gemini API key <em>(optional — for AI context)</em>
          </span>
          <input
            type="password"
            value={draft.geminiKey}
            onChange={(e) => setDraft({ ...draft, geminiKey: e.target.value })}
            placeholder="AIza…"
            spellCheck={false}
          />
        </label>
        <p className="modal__hint">
          Get a free key at{" "}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            aistudio.google.com/apikey
          </a>
          . Stored only in this browser and sent directly to Google.
        </p>

        <label className="field">
          <span>Gemini model</span>
          <input
            value={draft.geminiModel}
            onChange={(e) => setDraft({ ...draft, geminiModel: e.target.value })}
            placeholder="gemini-3.1-flash-lite"
            spellCheck={false}
          />
        </label>

        <p className="modal__hint">
          Note: delivery is fire-and-forget — the browser can't read the relay's
          response, so a successful send here only means the request left your
          browser, not that the relay accepted it.
        </p>

        {result && (
          <p className={`testresult ${result.ok ? "testresult--ok" : "testresult--err"}`}>
            {result.message}
          </p>
        )}

        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={runTest} disabled={testing}>
            {testing ? "Sending…" : "Send test ping"}
          </button>
          <span className="spacer" />
          <button className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn--primary" onClick={() => onSave(draft)}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
