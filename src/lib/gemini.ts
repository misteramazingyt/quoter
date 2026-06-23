import type { Quote } from "./quotes";

export interface QuoteContext {
  bio: string;
  synopsis: string;
  localContext: string;
}

// Generative Language API. The key is the user's own (entered in Settings, kept
// in their browser) and is sent as a query param — this is a direct
// browser→Google call, which Google's API allows via CORS. The model id is
// configurable in Settings.
const endpointFor = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.trim())}:generateContent`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    bio: { type: "string" },
    synopsis: { type: "string" },
    localContext: { type: "string" },
  },
  required: ["bio", "synopsis", "localContext"],
};

function prompt(quote: Quote): string {
  return [
    `Quote: "${quote.content}"`,
    `Attributed to: ${quote.author}`,
    "",
    "Provide concise scholarly context as JSON with three fields:",
    "- bio: 2–3 sentences on who the author is and why they matter.",
    "- synopsis: 2–3 sentences summarizing the specific work/text this quote is from. If the source work is uncertain, say so briefly and describe the kind of writing it comes from.",
    "- localContext: 2–4 sentences on the quote's place in that text — what surrounds it, and its purpose or function (the argument it advances, the rhetorical move, the idea it crystallizes).",
    "Be accurate and specific; do not invent a source. Plain prose, no markdown.",
  ].join("\n");
}

const memCache = new Map<string, QuoteContext>();
const keyOf = (q: Quote) => `${q.author}::${q.content}`;

function sessionGet(k: string): QuoteContext | null {
  try {
    const raw = sessionStorage.getItem(`quoter.ctx.${k}`);
    return raw ? (JSON.parse(raw) as QuoteContext) : null;
  } catch {
    return null;
  }
}
function sessionSet(k: string, v: QuoteContext): void {
  try {
    sessionStorage.setItem(`quoter.ctx.${k}`, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

export function hasGeminiKey(key: string): boolean {
  return key.trim().length > 0;
}

export async function fetchQuoteContext(
  quote: Quote,
  apiKey: string,
  model: string,
  signal?: AbortSignal,
): Promise<QuoteContext> {
  const k = `${model}::${keyOf(quote)}`;
  const cached = memCache.get(k) ?? sessionGet(k);
  if (cached) {
    memCache.set(k, cached);
    return cached;
  }

  let res: Response;
  try {
    res = await fetch(`${endpointFor(model)}?key=${encodeURIComponent(apiKey.trim())}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt(quote) }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });
  } catch {
    throw new Error("Couldn't reach Gemini. Check your connection.");
  }

  if (!res.ok) {
    let detail = `${res.status}`;
    try {
      const e = await res.json();
      detail = e?.error?.message ?? detail;
    } catch {
      /* ignore */
    }
    if (res.status === 400 || res.status === 403) {
      throw new Error(`Gemini rejected the request — check your API key. (${detail})`);
    }
    throw new Error(`Gemini error: ${detail}`);
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no content.");

  let parsed: QuoteContext;
  try {
    parsed = JSON.parse(text) as QuoteContext;
  } catch {
    throw new Error("Gemini returned an unexpected format.");
  }
  memCache.set(k, parsed);
  sessionSet(k, parsed);
  return parsed;
}
