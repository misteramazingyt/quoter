// Wikiquote wikitext -> clean ENGLISH quotes. Kept in sync with the runtime
// parser in src/lib/wikiquote.ts (same heuristics).
//
// Many pages (esp. classical authors) put the original-language text on the
// top-level "*" bullet and the English translation on a "**" sub-bullet. So for
// each quote block we consider the bullet plus its sub-bullets and pick the
// English one — verified with a common-word coverage test, not just "has a word
// that also exists in English" (Latin shares "in", "a", etc.).

const EXCLUDE_SECTION =
  /(quotes about|about|misattributed|disputed|attributed|external links|see also|references|bibliography|notes|further reading)/i;

// ~200 of the most common English words — enough to tell English prose apart
// from Latin/French/German/Spanish reliably.
const COMMON_EN = new Set(
  ("the of to and a in is it you that he was for on are with as i his they be at one have this from or had by but not what all were we when can said there use an each which do how their if will up other about out many then them these so some her would make like him into time has look more write go see no way could people than first been who its now find long down day did get come made may part over new take only little work know place year live me back give most very after thing our just name good man think say great where help through much before right too mean old any same tell follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play air away house point page letter mother answer found study learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left don few while along might close something seem next hard open example begin life always those both paper together got group often run important until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far indian really almost let above girl sometimes mountain cut young talk soon list song being leave family it's").split(/\s+/),
);

export function englishHits(text) {
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  let hits = 0;
  for (const w of words) if (COMMON_EN.has(w)) hits++;
  return { words: words.length, hits, ratio: words.length ? hits / words.length : 0 };
}

export function isEnglish(text) {
  const { words, hits, ratio } = englishHits(text);
  return words >= 3 && hits >= 2 && ratio >= 0.22;
}

export function cleanMarkup(s) {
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

function structOk(t) {
  return t.length >= 16 && t.length <= 360 && /[.!?…"”']$/.test(t);
}

// Choose the English quote for a block: prefer the main bullet if it's English,
// else the longest English sub-bullet (the translation). Returns null if none.
function pickEnglish(starText, children) {
  if (structOk(starText) && isEnglish(starText)) return starText;
  const eng = children.filter((c) => structOk(c) && isEnglish(c)).sort((a, b) => b.length - a.length);
  return eng[0] ?? null;
}

export function parseQuotes(wikitext) {
  const out = [];
  let allowed = false;
  let star = null;
  let children = [];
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
    } else if (line.trim() === "") {
      // blank line keeps the current block open (sub-bullets may follow)
    } else {
      flush();
    }
  }
  flush();
  return out;
}
