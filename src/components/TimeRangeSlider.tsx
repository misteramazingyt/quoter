import { useCallback, useRef } from "react";
import {
  AXIS_TICKS,
  formatYear,
  posFromYear,
  yearFromPos,
} from "../lib/timescale";

interface Props {
  minYear: number;
  maxYear: number;
  onChange: (minYear: number, maxYear: number) => void;
}

const MIN_GAP = 0.015; // keep the thumbs from overlapping (in position units)

export function TimeRangeSlider({ minYear, maxYear, onChange }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<"lo" | "hi" | null>(null);

  const lo = posFromYear(minYear);
  const hi = posFromYear(maxYear);

  const posFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width));
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragging.current) return;
      const p = posFromClientX(e.clientX);
      if (dragging.current === "lo") {
        onChange(yearFromPos(Math.min(p, hi - MIN_GAP)), maxYear);
      } else {
        onChange(minYear, yearFromPos(Math.max(p, lo + MIN_GAP)));
      }
    },
    [hi, lo, maxYear, minYear, onChange, posFromClientX],
  );

  const stop = useCallback(() => {
    dragging.current = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", stop);
  }, [onPointerMove]);

  const startDrag = (thumb: "lo" | "hi") => (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = thumb;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stop);
  };

  // Click on the track moves the nearer thumb to that point.
  const onTrackDown = (e: React.PointerEvent) => {
    if (e.target !== trackRef.current && !(e.target as HTMLElement).classList.contains("tr-fill")) return;
    const p = posFromClientX(e.clientX);
    if (Math.abs(p - lo) <= Math.abs(p - hi)) onChange(yearFromPos(Math.min(p, hi - MIN_GAP)), maxYear);
    else onChange(minYear, yearFromPos(Math.max(p, lo + MIN_GAP)));
  };

  return (
    <div className="tr">
      <div className="tr-range">
        <span>{formatYear(minYear)}</span>
        <span>–</span>
        <span>{formatYear(maxYear)}</span>
      </div>

      <div className="tr-track" ref={trackRef} onPointerDown={onTrackDown}>
        <div
          className="tr-fill"
          style={{ left: `${lo * 100}%`, right: `${(1 - hi) * 100}%` }}
        />
        <button
          type="button"
          className="tr-thumb"
          style={{ left: `${lo * 100}%` }}
          onPointerDown={startDrag("lo")}
          aria-label={`Start year: ${formatYear(minYear)}`}
        />
        <button
          type="button"
          className="tr-thumb"
          style={{ left: `${hi * 100}%` }}
          onPointerDown={startDrag("hi")}
          aria-label={`End year: ${formatYear(maxYear)}`}
        />
      </div>

      <div className="tr-axis">
        {AXIS_TICKS.map((y) => (
          <span key={y} className="tr-tick" style={{ left: `${posFromYear(y) * 100}%` }}>
            {formatYear(y)}
          </span>
        ))}
      </div>
    </div>
  );
}
