import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  type CategoryKey,
} from "../lib/categories";
import { computeAuthors, isFullRange } from "../lib/filter";
import { MIN_YEAR, NOW, TIME_PRESETS } from "../lib/timescale";
import { TimeRangeSlider } from "./TimeRangeSlider";

export type Filters = Record<CategoryKey, boolean>;

interface Props {
  filters: Filters;
  intersect: boolean;
  minYear: number;
  maxYear: number;
  onChangeFilters: (next: Filters) => void;
  onChangeIntersect: (next: boolean) => void;
  onChangeTime: (minYear: number, maxYear: number) => void;
  onClose: () => void;
}

const NO_FILTERS: Filters = {
  philosophy: false,
  literature: false,
  science: false,
  mysticism: false,
  criticalTheory: false,
};

export function FilterModal({
  filters,
  intersect,
  minYear,
  maxYear,
  onChangeFilters,
  onChangeIntersect,
  onChangeTime,
  onClose,
}: Props) {
  const selected = CATEGORY_ORDER.filter((k) => filters[k]);
  const canIntersect = selected.length >= 2;
  const count = computeAuthors(selected, intersect, minYear, maxYear).length;
  const fullRange = isFullRange(minYear, maxYear);
  const activePreset = TIME_PRESETS.find((p) => p.start === minYear && p.end === maxYear)?.key;

  const combiner = selected.length >= 2 ? (intersect ? " ∩ " : " ∪ ") : "";
  const expr = selected.length ? selected.map((k) => CATEGORY_LABELS[k]).join(combiner) : "All categories";

  let summary: string;
  if (count === 0) summary = "No authors match these filters";
  else summary = `${count} author${count === 1 ? "" : "s"}`;

  return (
    <div className="modal__backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Filter</h2>

        <h3 className="modal__sub">Category</h3>
        <div className="chips">
          {CATEGORY_ORDER.map((k) => (
            <button
              key={k}
              className={`chip ${filters[k] ? "chip--on" : ""}`}
              onClick={() => onChangeFilters({ ...filters, [k]: !filters[k] })}
            >
              {CATEGORY_LABELS[k]}
            </button>
          ))}
        </div>

        <label className={`toggle ${canIntersect ? "" : "toggle--disabled"}`}>
          <input
            type="checkbox"
            checked={intersect}
            disabled={!canIntersect}
            onChange={(e) => onChangeIntersect(e.target.checked)}
          />
          <span>
            Intersection only <em>(authors in every selected category)</em>
          </span>
        </label>

        <h3 className="modal__sub">
          Time period {!fullRange && <span className="modal__subnote">· narrowed</span>}
        </h3>
        <div className="chips">
          {TIME_PRESETS.map((p) => (
            <button
              key={p.key}
              className={`chip ${activePreset === p.key ? "chip--on" : ""}`}
              onClick={() => onChangeTime(p.start, p.end)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <TimeRangeSlider minYear={minYear} maxYear={maxYear} onChange={onChangeTime} />

        <p className="filter-summary">
          <span className="filter-expr">{expr}</span>
          <span>{summary}</span>
        </p>

        <div className="modal__actions">
          <button
            className="btn btn--ghost"
            onClick={() => {
              onChangeFilters(NO_FILTERS);
              onChangeIntersect(false);
              onChangeTime(MIN_YEAR, NOW);
            }}
          >
            Reset all
          </button>
          <span className="spacer" />
          <button className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
