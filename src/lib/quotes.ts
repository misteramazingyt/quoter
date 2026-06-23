export interface Quote {
  content: string;
  author: string;
}

// Offline fallback so the app is still usable if Wikiquote is unreachable.
const FALLBACK: Quote[] = [
  { content: "The unexamined life is not worth living.", author: "Socrates" },
  { content: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Will Durant" },
  { content: "He who has a why to live can bear almost any how.", author: "Friedrich Nietzsche" },
  { content: "The wound is the place where the Light enters you.", author: "Rumi" },
  { content: "Everything can be taken from a man but one thing: the last of the human freedoms.", author: "Viktor Frankl" },
  { content: "Hope is the thing with feathers that perches in the soul.", author: "Emily Dickinson" },
  { content: "The most terrifying thing is to accept oneself completely.", author: "Carl Jung" },
  { content: "Between stimulus and response there is a space. In that space is our power to choose.", author: "Viktor Frankl" },
];

export function randomFallbackQuote(): Quote {
  return FALLBACK[Math.floor(Math.random() * FALLBACK.length)];
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
