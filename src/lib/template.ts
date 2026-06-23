import type { Quote } from "./quotes";

export interface CardFields {
  /** "Why this matters now" — the pressure. */
  pressure?: string;
  /** "Big idea" — one sentence. */
  bigIdea?: string;
  /** "Repeatable phrase" — key phrase. */
  repeatablePhrase?: string;
  /** "Final line" — closing sentence. */
  finalLine?: string;
}

/** Use the typed value if the user filled it in, otherwise keep the placeholder. */
function fill(value: string | undefined, placeholder: string): string {
  const v = value?.trim();
  return v ? v : placeholder;
}

/**
 * Build the 15-Minute Sermon Card markdown. The quote always populates the
 * Source blockquote; the quick-form fields are substituted when provided, and
 * the remaining structured fields stay as bracketed placeholders to flesh out
 * later in Obsidian.
 *
 * The two trailing spaces after each bold label are intentional — they are
 * markdown hard line breaks so the value renders on the next line.
 */
export function buildCardMarkdown(quote: Quote, fields: CardFields): string {
  const source = quote.author && quote.author !== "Unknown"
    ? `> “${quote.content}”\n> — ${quote.author}`
    : `> “${quote.content}”`;

  return `# 15-Minute Sermon Card

**Source:**
${source}

**Why this matters now:**
${fill(fields.pressure, "[pressure]")}

**Big idea:**
${fill(fields.bigIdea, "[one sentence]")}

**Human problem:**
We tend to [verb] because [reason].

**Turn:**
We think [common view], but the text shows [deeper truth].

**Image:**
This is like [analogy/story/scene].

**Three moves:**
1. First, notice [surface claim].
2. Underneath that is [problem/tension].
3. The invitation/judgment/truth is [turn].

**Response:**
So we should [do/see/admit/release/practice].

**Repeatable phrase:**
“${fill(fields.repeatablePhrase, "[key phrase]")}”

**Final line:**
“${fill(fields.finalLine, "[closing sentence]")}”
`;
}

/**
 * Build a filesystem-safe note filename, unique to the second so repeated saves
 * land in their own files, e.g. `15-Min Sermon — Socrates — 2026-06-22 0914.md`.
 */
export function buildFilename(quote: Quote): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}`;
  const words = quote.content.split(/\s+/).slice(0, 6).join(" ");
  const stem = (quote.author && quote.author !== "Unknown" ? quote.author : words)
    // Strip characters Obsidian / the filesystem dislike.
    .replace(/[\\/:*?"<>|#^[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return `15-Min Sermon — ${stem || "quote"} — ${date} ${time}.md`;
}
