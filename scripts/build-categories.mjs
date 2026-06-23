// Validates candidate authors against Wikiquote and generates src/lib/categories.ts
// from those that actually yield quotes. Re-run to add/adjust authors:
//   node scripts/build-categories.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { parseQuotes } from "./wikiquote-parse.mjs";
import { BLOCKLIST } from "./blocklist.mjs";

const API = "https://en.wikiquote.org/w/api.php";
const MIN_QUOTES = 5;

// Candidate authors per category (Wikiquote page titles). Authors may appear in
// several categories so intersections are meaningful. Names that don't resolve
// to a page with >= MIN_QUOTES are dropped automatically (reported below).
const CANDIDATES = {
  philosophy: [
    "Socrates", "Plato", "Aristotle", "Heraclitus", "Parmenides", "Pythagoras",
    "Epicurus", "Epictetus", "Marcus Aurelius", "Seneca the Younger", "Cicero",
    "Diogenes of Sinope", "Plotinus", "Zeno of Citium", "Lucretius", "Boethius",
    "Confucius", "Laozi", "Mencius", "Zhuangzi", "Sun Tzu", "Chanakya",
    "Augustine of Hippo", "Thomas Aquinas", "Anselm of Canterbury", "Peter Abelard",
    "Maimonides", "Avicenna", "Averroes", "Al-Ghazali", "William of Ockham", "Erasmus",
    "Francis Bacon", "René Descartes", "Baruch Spinoza", "Gottfried Wilhelm Leibniz",
    "Thomas Hobbes", "John Locke", "George Berkeley", "David Hume", "Blaise Pascal",
    "Montesquieu", "Voltaire", "Jean-Jacques Rousseau", "Immanuel Kant",
    "Georg Wilhelm Friedrich Hegel", "Arthur Schopenhauer", "Søren Kierkegaard",
    "Friedrich Nietzsche", "John Stuart Mill", "Jeremy Bentham", "Karl Marx",
    "Ralph Waldo Emerson", "Henry David Thoreau", "William James",
    "Charles Sanders Peirce", "Henri Bergson", "Bertrand Russell",
    "Ludwig Wittgenstein", "Martin Heidegger", "Edmund Husserl", "Jean-Paul Sartre",
    "Albert Camus", "Simone de Beauvoir", "Maurice Merleau-Ponty",
    "Alfred North Whitehead", "John Dewey", "George Santayana", "Karl Popper",
    "Hannah Arendt", "Isaiah Berlin", "Willard Van Orman Quine", "Thomas Nagel",
    "Bernard Williams", "Iris Murdoch", "Mortimer J. Adler", "Alasdair MacIntyre",
    "Charles Taylor", "Martha Nussbaum", "Simone Weil", "Rabindranath Tagore",
    "Swami Vivekananda", "Jiddu Krishnamurti", "Sri Aurobindo",
  ],
  literature: [
    "Homer", "Hesiod", "Sappho", "Aeschylus", "Sophocles", "Euripides",
    "Aristophanes", "Virgil", "Ovid", "Horace", "Dante Alighieri", "Geoffrey Chaucer",
    "Miguel de Cervantes", "William Shakespeare", "John Milton", "Molière",
    "Jean Racine", "John Donne", "John Bunyan", "Jonathan Swift", "Alexander Pope",
    "Samuel Johnson", "Johann Wolfgang von Goethe", "Friedrich Schiller",
    "William Blake", "William Wordsworth", "Samuel Taylor Coleridge", "Lord Byron",
    "Percy Bysshe Shelley", "John Keats", "Jane Austen", "Mary Shelley",
    "Charles Dickens", "Charlotte Brontë", "Emily Brontë", "George Eliot",
    "Walt Whitman", "Emily Dickinson", "Edgar Allan Poe", "Nathaniel Hawthorne",
    "Herman Melville", "Mark Twain", "Victor Hugo", "Honoré de Balzac",
    "Gustave Flaubert", "Charles Baudelaire", "Arthur Rimbaud", "Fyodor Dostoevsky",
    "Leo Tolstoy", "Anton Chekhov", "Henrik Ibsen", "Oscar Wilde", "Thomas Hardy",
    "Marcel Proust", "Franz Kafka", "James Joyce", "Virginia Woolf", "T. S. Eliot",
    "Ezra Pound", "William Butler Yeats", "Rainer Maria Rilke", "D. H. Lawrence",
    "Ernest Hemingway", "William Faulkner", "F. Scott Fitzgerald", "George Orwell",
    "Aldous Huxley", "Jorge Luis Borges", "Gabriel García Márquez", "Samuel Beckett",
    "Vladimir Nabokov", "Hermann Hesse", "Thomas Mann", "Kahlil Gibran",
    "Toni Morrison", "Maya Angelou", "Italo Calvino", "Fernando Pessoa",
    "Ralph Waldo Emerson", "Rabindranath Tagore", "Albert Camus",
  ],
  science: [
    "Pythagoras", "Euclid", "Archimedes", "Galileo Galilei", "Johannes Kepler",
    "Isaac Newton", "Gottfried Wilhelm Leibniz", "Blaise Pascal",
    "Pierre-Simon Laplace", "Carl Friedrich Gauss", "Michael Faraday",
    "James Clerk Maxwell", "Henri Poincaré", "Marie Curie", "Albert Einstein",
    "Niels Bohr", "Max Planck", "Werner Heisenberg", "Erwin Schrödinger",
    "Paul Dirac", "Richard Feynman", "Murray Gell-Mann", "Stephen Hawking",
    "Freeman Dyson", "Roger Penrose", "Charles Darwin", "Gregor Mendel",
    "Louis Pasteur", "Claude Bernard", "Thomas Henry Huxley", "Rachel Carson",
    "E. O. Wilson", "Stephen Jay Gould", "Richard Dawkins", "James D. Watson",
    "Carl Linnaeus", "Leonardo da Vinci", "Nikola Tesla", "Thomas Edison",
    "Alexander von Humboldt", "Carl Sagan", "Alan Turing", "John von Neumann",
    "Norbert Wiener", "Claude Shannon", "Buckminster Fuller", "Jared Diamond",
    "Francis Bacon", "René Descartes", "Aristotle", "Sigmund Freud", "Carl Jung",
    "William James", "Jean Piaget", "B. F. Skinner", "Abraham Maslow",
    "Viktor Frankl", "Ivan Pavlov",
  ],
  mysticism: [
    "Augustine of Hippo", "Pseudo-Dionysius the Areopagite", "Meister Eckhart",
    "Hildegard of Bingen", "Bernard of Clairvaux", "Francis of Assisi",
    "Thomas à Kempis", "Julian of Norwich", "Catherine of Siena", "Teresa of Ávila",
    "John of the Cross", "Ignatius of Loyola", "Jakob Böhme", "Thomas Merton",
    "Simone Weil", "Pierre Teilhard de Chardin", "Henri Nouwen", "Rumi", "Al-Ghazali",
    "Ibn Arabi", "Hafez", "Attar of Nishapur", "Omar Khayyam", "Kabir",
    "Gautama Buddha", "Bodhidharma", "Laozi", "Zhuangzi", "Adi Shankara",
    "Ramakrishna", "Swami Vivekananda", "Paramahansa Yogananda", "Ramana Maharshi",
    "Sri Aurobindo", "Jiddu Krishnamurti", "Dalai Lama", "Thich Nhat Hanh",
    "Pema Chödrön", "D. T. Suzuki", "Nisargadatta Maharaj", "Osho",
    "Kahlil Gibran", "Hermes Trismegistus", "Paracelsus", "Emanuel Swedenborg",
    "William Blake", "Helena Blavatsky", "Aleister Crowley", "Carl Jung",
    "Rudolf Steiner", "G. I. Gurdjieff", "Manly P. Hall", "Alan Watts",
    "Eckhart Tolle", "Plotinus", "Martin Buber", "Abraham Joshua Heschel",
    "Anthony de Mello", "Hazrat Inayat Khan", "Black Elk", "Evelyn Underhill",
    "Idries Shah", "Huston Smith", "Ram Dass", "Sadhguru", "Adyashanti",
    "Mansur Al-Hallaj", "Yunus Emre", "Gregory of Nyssa", "Nicholas of Cusa",
    "Angelus Silesius", "George Fox", "Anandamayi Ma", "Sri Ramana Maharshi",
    "Khalil Gibran", "Frithjof Schuon", "Bawa Muhaiyaddeen", "Symeon the New Theologian",
    "Mooji", "Sri Nisargadatta Maharaj", "Jalaluddin Rumi", "Rabia Basri",
  ],
  criticalTheory: [
    "Theodor Adorno", "Max Horkheimer", "Herbert Marcuse", "Walter Benjamin",
    "Erich Fromm", "Jürgen Habermas", "Karl Marx", "Friedrich Engels",
    "Antonio Gramsci", "Georg Lukács", "Rosa Luxemburg", "Louis Althusser",
    "Michel Foucault", "Jacques Derrida", "Jean-François Lyotard", "Gilles Deleuze",
    "Jean Baudrillard", "Roland Barthes", "Julia Kristeva", "Pierre Bourdieu",
    "Jacques Lacan", "Hannah Arendt", "Simone de Beauvoir", "Frantz Fanon",
    "Edward Said", "Bell hooks", "Judith Butler", "Slavoj Žižek", "Fredric Jameson",
    "Stuart Hall (cultural theorist)", "Cornel West", "Audre Lorde", "Susan Sontag",
    "Noam Chomsky", "Terry Eagleton", "Raymond Williams", "Guy Debord",
    "Ernst Bloch", "Wilhelm Reich", "Henri Lefebvre", "Giorgio Agamben",
    "Antonio Negri", "Michael Hardt", "Chantal Mouffe", "Ernesto Laclau",
    "Paul Gilroy", "Gayatri Chakravorty Spivak", "Homi K. Bhabha", "Angela Davis",
    "Mark Fisher", "Byung-Chul Han", "Wendy Brown", "Donna Haraway", "Sara Ahmed",
    "Cornelius Castoriadis", "Axel Honneth", "Nancy Fraser", "Jean-Luc Nancy",
  ],
};

// Merge in the Wikidata/SPARQL candidates (scripts/candidates.json) for the
// occupation-driven categories, unioned with the curated lists above.
try {
  const sparql = JSON.parse(readFileSync(new URL("./candidates.json", import.meta.url), "utf8"));
  for (const cat of ["philosophy", "literature", "science"]) {
    if (sparql[cat]) CANDIDATES[cat] = [...new Set([...CANDIDATES[cat], ...sparql[cat]])];
  }
  console.log("Merged SPARQL candidates:", Object.fromEntries(Object.entries(sparql).map(([k, v]) => [k, v.length])));
} catch {
  console.log("No candidates.json — using curated lists only.");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns { canonical, quotes } | "missing" (real 404) | null (transient, e.g.
// Wikimedia's non-JSON "You are making too many requests" rate-limit response).
async function fetchQuotes(title) {
  const url = `${API}?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json&formatversion=2&redirects=1&origin=*`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "QuoterApp/1.0 (build script; contact: local)" } });
    if (!r.ok) return null;
    const text = await r.text();
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      return null; // rate-limited / non-JSON
    }
    if (j.error) return j.error.code === "missingtitle" ? "missing" : null;
    return { title: j.parse.title, quotes: parseQuotes(j.parse.wikitext) };
  } catch {
    return null;
  }
}

// Validate sequentially and slowly — Wikimedia aggressively rate-limits the
// anonymous API. Crucially we only DROP an author on a definitive negative
// (a real missing page, or a page we actually read that parses thin). If every
// attempt was rate-limited we KEEP the author (these are curated, famous, and
// the runtime resolves the title with redirects) and flag it as unverified.
const allTitles = [...new Set(Object.values(CANDIDATES).flat())];
const resolved = new Map(); // original title -> { canonical, count } | null
const unverified = [];
let done = 0;
for (const t of allTitles) {
  let res = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    res = await fetchQuotes(t);
    if (res === "missing" || (res && typeof res === "object")) break;
    await sleep(1500 + 1500 * attempt + Math.random() * 600); // backoff on rate-limit
  }
  if (res && typeof res === "object") {
    if (res.quotes.length >= MIN_QUOTES) resolved.set(t, { canonical: res.title, count: res.quotes.length });
    else resolved.set(t, null); // confirmed thin
  } else if (res === "missing") {
    resolved.set(t, null); // confirmed absent
  } else {
    resolved.set(t, { canonical: t, count: -1 }); // never got a clean read — keep
    unverified.push(t);
  }
  done++;
  if (done % 25 === 0) process.stderr.write(`  …validated ${done}/${allTitles.length}\n`);
  await sleep(650 + Math.random() * 300);
}

// Build category -> canonical titles (deduped), dropping failures.
const out = {};
const dropped = {};
for (const [cat, names] of Object.entries(CANDIDATES)) {
  const keep = [];
  const drop = [];
  const seen = new Set();
  for (const n of names) {
    const r = resolved.get(n);
    if (r && !seen.has(r.canonical) && !BLOCKLIST.has(r.canonical)) {
      keep.push(r.canonical);
      seen.add(r.canonical);
    } else if (!r) {
      drop.push(n);
    }
  }
  keep.sort();
  out[cat] = keep;
  dropped[cat] = drop;
}

const totalKept = new Set(Object.values(out).flat());
const fmt = (arr) =>
  arr.length ? arr.map((s) => JSON.stringify(s)).join(", ") : "";

const file = `// AUTO-GENERATED by scripts/build-categories.mjs — do not edit by hand.
// Authors are Wikiquote page titles, validated to yield >= ${MIN_QUOTES} quotes.
// Re-run \`node scripts/build-categories.mjs\` to regenerate.

export type CategoryKey =
  | "philosophy"
  | "literature"
  | "science"
  | "mysticism"
  | "criticalTheory";

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  philosophy: "Philosophy",
  literature: "Literature",
  science: "Science",
  mysticism: "Mysticism & Occult",
  criticalTheory: "Critical Theory",
};

export const CATEGORY_ORDER: CategoryKey[] = [
  "philosophy", "literature", "science", "mysticism", "criticalTheory",
];

export const CATEGORY_AUTHORS: Record<CategoryKey, string[]> = {
  philosophy: [${fmt(out.philosophy)}],
  literature: [${fmt(out.literature)}],
  science: [${fmt(out.science)}],
  mysticism: [${fmt(out.mysticism)}],
  criticalTheory: [${fmt(out.criticalTheory)}],
};

/** Sorted union of every categorized author — the pool used for "All". */
export const ALL_AUTHORS: string[] = [
  ${[...totalKept].sort().map((s) => JSON.stringify(s)).join(",\n  ")},
];

/**
 * Resolve toggled categories to the authors to draw from.
 * - no category selected → ALL_AUTHORS
 * - union mode → authors in ANY selected category
 * - intersect mode → authors in ALL selected categories (may be empty)
 */
export function resolveAuthors(selected: CategoryKey[], intersect: boolean): string[] {
  if (selected.length === 0) return ALL_AUTHORS;
  const sets = selected.map((k) => new Set(CATEGORY_AUTHORS[k]));
  let acc = sets[0];
  for (let i = 1; i < sets.length; i++) {
    acc = intersect
      ? new Set([...acc].filter((x) => sets[i].has(x)))
      : new Set([...acc, ...sets[i]]);
  }
  return [...acc].sort();
}
`;

writeFileSync(new URL("../src/lib/categories.ts", import.meta.url), file);

console.log("Generated src/lib/categories.ts");
for (const cat of Object.keys(CANDIDATES)) {
  console.log(`  ${cat}: ${out[cat].length} kept` + (dropped[cat].length ? `, dropped: ${dropped[cat].join(", ")}` : ""));
}
console.log(`  total unique authors: ${totalKept.size}`);
if (unverified.length) {
  console.log(`  unverified (kept, never got a clean read — eyeball these): ${unverified.join(", ")}`);
}
