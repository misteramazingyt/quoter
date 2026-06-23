// Fetches an author's portrait from Wikipedia (page lead image) for the glass
// UI background. CORS-enabled via origin=*, served from upload.wikimedia.org.
// (DuckDuckGo image search has no API and no CORS, so it can't be used from a
// static browser app — Wikimedia is the clean, high-quality, CORS-safe source.)
const API = "https://en.wikipedia.org/w/api.php";

const memCache = new Map<string, string | null>();

function sessionGet(title: string): string | null | undefined {
  try {
    const raw = sessionStorage.getItem(`quoter.img.${title}`);
    return raw === null ? undefined : (JSON.parse(raw) as string | null);
  } catch {
    return undefined;
  }
}
function sessionSet(title: string, url: string | null): void {
  try {
    sessionStorage.setItem(`quoter.img.${title}`, JSON.stringify(url));
  } catch {
    /* ignore */
  }
}

/** Returns a portrait URL for the author, or null if Wikipedia has none. */
export async function fetchAuthorImage(title: string, signal?: AbortSignal): Promise<string | null> {
  if (memCache.has(title)) return memCache.get(title)!;
  const s = sessionGet(title);
  if (s !== undefined) {
    memCache.set(title, s);
    return s;
  }
  const url =
    `${API}?action=query&format=json&formatversion=2&redirects=1` +
    `&prop=pageimages&piprop=thumbnail|original&pithumbsize=1000&titles=${encodeURIComponent(title)}&origin=*`;
  let result: string | null = null;
  try {
    const res = await fetch(url, { signal });
    if (res.ok) {
      const data = await res.json();
      const page = data?.query?.pages?.[0];
      result = page?.thumbnail?.source ?? page?.original?.source ?? null;
    }
  } catch {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    result = null;
  }
  memCache.set(title, result);
  sessionSet(title, result);
  return result;
}
