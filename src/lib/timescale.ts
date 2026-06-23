// Maps years to a 0..1 slider position on a (roughly) log scale of "years before
// present", so the recent past gets far more of the bar than deep antiquity —
// i.e. windows on the right are narrower in years than windows on the left.

export const NOW = new Date().getFullYear();
export const MIN_YEAR = -8000;

const MAX_YBP = NOW - MIN_YEAR; // years before present at the left edge
const LOG_MAX = Math.log(MAX_YBP + 1);

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Year → position in [0,1]. 0 = MIN_YEAR (8000 BC), 1 = present. */
export function posFromYear(year: number): number {
  const ybp = NOW - clamp(year, MIN_YEAR, NOW);
  return 1 - Math.log(ybp + 1) / LOG_MAX;
}

/** Position in [0,1] → year (integer). */
export function yearFromPos(pos: number): number {
  const ybp = Math.exp((1 - clamp(pos, 0, 1)) * LOG_MAX) - 1;
  return Math.round(NOW - ybp);
}

export function formatYear(year: number): string {
  if (year >= NOW) return "Now";
  return year < 0 ? `${-year} BC` : `${year} CE`;
}

export interface TimePreset {
  key: string;
  label: string;
  start: number;
  end: number;
}

// Each preset sets the [start, end] window (negative = BCE). Windows may overlap.
export const TIME_PRESETS: TimePreset[] = [
  { key: "indo-meso-egypt", label: "Ancient Indo-Meso-Egypt", start: -8000, end: -500 },
  { key: "greece-rome", label: "Ancient Greece & Rome", start: -800, end: 500 },
  { key: "late-antiquity", label: "Late Antiquity", start: 200, end: 700 },
  { key: "middle-ages", label: "Middle Ages", start: 500, end: 1500 },
  { key: "enlightenment", label: "Enlightenment", start: 1620, end: 1800 },
  { key: "industrial", label: "Industrial Society", start: 1800, end: 1920 },
  { key: "information", label: "Information Age", start: 1921, end: 1999 },
  { key: "digital", label: "Digital Age", start: 2000, end: NOW },
];

// Axis labels to draw under the slider, positioned by the log scale.
export const AXIS_TICKS = [-8000, -1000, 1, 1000, 1500, 1800, 1900, NOW];
