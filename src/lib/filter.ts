import { resolveAuthors, type CategoryKey } from "./categories";
import { AUTHOR_SPANS } from "./author-spans";
import { MIN_YEAR, NOW } from "./timescale";

/** The default (full) time window applies no temporal filtering. */
export function isFullRange(minYear: number, maxYear: number): boolean {
  return minYear <= MIN_YEAR && maxYear >= NOW;
}

/**
 * Authors matching both the category selection and the time window. An author
 * matches a window when their lifespan OVERLAPS it (so e.g. Chomsky, born 1928,
 * still counts in the Digital Age). At full range no temporal filter applies;
 * authors with an unknown span are only included at full range.
 */
export function computeAuthors(
  selected: CategoryKey[],
  intersect: boolean,
  minYear: number,
  maxYear: number,
): string[] {
  const base = resolveAuthors(selected, intersect);
  if (isFullRange(minYear, maxYear)) return base;
  return base.filter((a) => {
    const span = AUTHOR_SPANS[a];
    return span != null && span[0] <= maxYear && span[1] >= minYear;
  });
}
