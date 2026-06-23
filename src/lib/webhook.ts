export interface WebhookConfig {
  /** Base webhook URL from obsidian-buffer.web.app (the token is part of it). */
  webhookUrl: string;
  /** Vault-relative folder for new cards, e.g. "Inbox/quotes". */
  folder: string;
  /** Google Gemini API key for the AI context panel (stored only in-browser). */
  geminiKey: string;
  /** Gemini model id used for the AI context panel. */
  geminiModel: string;
  /** Visual style for the quote card. */
  uiStyle: UiStyle;
}

export type UiStyle = "card" | "glass";

export const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";

const STORAGE_KEY = "quoter.webhook.config";

// Pulled from .env at build time (local dev convenience only — see .env.example).
const ENV = import.meta.env as Record<string, string | undefined>;

const DEFAULTS: WebhookConfig = {
  webhookUrl: ENV.VITE_OBSIDIAN_WEBHOOK?.trim() || "",
  folder: ENV.VITE_OBSIDIAN_FOLDER?.trim() || "Inbox/quotes",
  geminiKey:
    (typeof __GEMINI_KEY__ !== "undefined" ? __GEMINI_KEY__.trim() : "") ||
    ENV.VITE_GEMINI_API_KEY?.trim() ||
    "",
  geminiModel: ENV.VITE_GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  uiStyle: "card",
};

export function loadConfig(): WebhookConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* ignore corrupt storage */
  }
  return { ...DEFAULTS };
}

export function saveConfig(config: WebhookConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isConfigured(config: WebhookConfig): boolean {
  return /^https?:\/\/\S+/i.test(config.webhookUrl.trim());
}

/** Replace the relay's `path` query param so this card lands at our chosen file. */
function urlForPath(webhookUrl: string, vaultPath: string): string {
  const u = new URL(webhookUrl.trim());
  u.searchParams.set("path", vaultPath);
  return u.toString();
}

function vaultPath(folder: string, filename: string): string {
  const clean = folder.replace(/^\/+|\/+$/g, "").trim();
  return clean ? `${clean}/${filename}` : filename;
}

/**
 * POST text to the relay. It doesn't return CORS headers, so we send in
 * `no-cors` mode: the request still reaches the server (POST + text/plain is a
 * CORS "simple request"), but the response is opaque — we can confirm the
 * request left the browser, not that the relay accepted it. A single request is
 * used so a card can't be written twice.
 */
async function postText(url: string, body: string): Promise<void> {
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
    });
  } catch {
    throw new Error("Couldn't reach the webhook URL. Check that it's correct and you're online.");
  }
}

/** Send a card to its own file under the configured folder. Returns the vault path. */
export async function sendCard(
  config: WebhookConfig,
  filename: string,
  markdown: string,
): Promise<string> {
  const path = vaultPath(config.folder, filename);
  await postText(urlForPath(config.webhookUrl, path), markdown);
  return path;
}

/** Send a recognizable test file so the user can verify wiring in their vault. */
export async function sendTest(config: WebhookConfig): Promise<string> {
  const stamp = new Date().toLocaleString();
  const path = vaultPath(config.folder, "Quoter connection test.md");
  await postText(urlForPath(config.webhookUrl, path), `🔔 Quoter test ping — ${stamp}\n`);
  return path;
}
