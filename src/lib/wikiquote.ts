import { type Quote, randomFallbackQuote, shuffle } from "./quotes";

// Reads quotes straight from Wikiquote's MediaWiki API. `origin=*` enables
// anonymous CORS, so this works from a static browser app.
const API = "https://en.wikiquote.org/w/api.php";

const EXCLUDE_SECTION =
  /(quotes about|about|misattributed|disputed|attributed|external links|see also|references|bibliography|notes|further reading)/i;

// Many pages (esp. classical authors) put the original-language text on the
// top-level "*" bullet and the English translation on a "**" sub-bullet, so for
// each block we pick the English line — verified with a common-word coverage
// test (Latin shares short words like "in"/"a" with English, so "has an English
// word" is not enough).
const COMMON_EN = new Set(
  ("the of to and a in is it you that he was for on are with as i his they be at one have this from or had by but not what all were we when can said there use an each which do how their if will up other about out many then them these so some her would make like him into time has look more write go see no way could people than first been who its now find long down day did get come made may part over new take only little work know place year live me back give most very after thing our just name good man think say great where help through much before right too mean old any same tell follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play air away house point page letter mother answer found study learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left don few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far really almost let above girl sometimes mountain cut young talk soon list song being leave family it's").split(/\s+/),
);

function isEnglish(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  if (words.length < 3) return false;
  let hits = 0;
  for (const w of words) if (COMMON_EN.has(w)) hits++;
  return hits >= 2 && hits / words.length >= 0.22;
}

function cleanMarkup(s: string): string {
  return s
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "")
    .replace(/<ref[^>]*\/>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\{\{[^{}]*\}\}/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[(?:https?:[^\s\]]+)\s+([^\]]+)\]/g, "$1")
    .replace(/\[(?:https?:[^\s\]]+)\]/g, "")
    .replace(/'''/g, "")
    .replace(/''/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function structOk(t: string): boolean {
  return t.length >= 16 && t.length <= 360 && /[.!?…"”']$/.test(t);
}

// Prefer the main bullet if it's English, else the longest English sub-bullet
// (the translation). Returns null if no English line is present.
function pickEnglish(star: string, children: string[]): string | null {
  if (structOk(star) && isEnglish(star)) return star;
  const eng = children.filter((c) => structOk(c) && isEnglish(c)).sort((a, b) => b.length - a.length);
  return eng[0] ?? null;
}

/** Extract clean English quotes from a page's wikitext. */
export function parseQuotes(wikitext: string): string[] {
  const out: string[] = [];
  let allowed = false;
  let star: string | null = null;
  let children: string[] = [];
  const flush = () => {
    if (star != null) {
      const q = pickEnglish(star, children);
      if (q) out.push(q);
    }
    star = null;
    children = [];
  };

  for (const line of wikitext.split("\n")) {
    const h = line.match(/^(==+)\s*(.+?)\s*==+\s*$/);
    if (h) {
      flush();
      const title = h[2];
      allowed = !EXCLUDE_SECTION.test(title) && (h[1].length > 2 || /quote/i.test(title));
      continue;
    }
    if (!allowed) continue;
    if (/^\*\*+/.test(line)) {
      if (star != null) children.push(cleanMarkup(line.replace(/^\*+\s*/, "")));
    } else if (/^\*[^*]/.test(line)) {
      flush();
      star = cleanMarkup(line.replace(/^\*\s*/, ""));
    } else if (line.trim() !== "") {
      flush();
    }
  }
  flush();
  return out;
}

const memCache = new Map<string, string[]>();

function sessionGet(title: string): string[] | null {
  try {
    const raw = sessionStorage.getItem(`quoter.wq.${title}`);
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}
function sessionSet(title: string, quotes: string[]): void {
  try {
    sessionStorage.setItem(`quoter.wq.${title}`, JSON.stringify(quotes));
  } catch {
    /* quota / unavailable — ignore */
  }
}

/** Fetch + parse + cache one author's quotes. Returns [] on failure. */
async function fetchAuthorQuotes(title: string, signal?: AbortSignal): Promise<string[]> {
  const cached = memCache.get(title) ?? sessionGet(title);
  if (cached) {
    memCache.set(title, cached);
    return cached;
  }
  const url =
    `${API}?action=parse&page=${encodeURIComponent(title)}` +
    `&prop=wikitext&format=json&formatversion=2&redirects=1&origin=*`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Wikiquote responded ${res.status}`);
  const json = (await res.json()) as { parse?: { wikitext?: string }; error?: unknown };
  const quotes = json.parse?.wikitext ? parseQuotes(json.parse.wikitext) : [];
  memCache.set(title, quotes);
  sessionSet(title, quotes);
  return quotes;
}

/**
 * Pick a random author from the pool and return a random quote of theirs.
 * Tries several authors in case one page fails or yields nothing; falls back to
 * the bundled list only if everything fails.
 */
export async function fetchRandomFromAuthors(
  authors: string[],
  signal?: AbortSignal,
): Promise<Quote> {
  for (const title of shuffle(authors).slice(0, 8)) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    try {
      const quotes = await fetchAuthorQuotes(title, signal);
      if (quotes.length) {
        return { content: quotes[Math.floor(Math.random() * quotes.length)], author: title };
      }
    } catch (err) {
      if (signal?.aborted) throw err;
      // try the next author
    }
  }
  return randomFallbackQuote();
}
