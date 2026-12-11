"use client";

/** A min/max slider: one track with two handles (two native range inputs laid
 *  over each other, so keys and screen readers work as usual; only their
 *  handles take the pointer, styled by `.dual-range` in app/globals.css).
 *  The span between the handles is filled in the brand colour. */
export function RangeSlider({ label, min, max, value: [lo, hi], onChange, disabled = false }: {
  label: string;
  /** Nothing to choose from (e.g. no unit left under the other filters). */
  disabled?: boolean;
  min: number;
  max: number;
  value: [number, number];
  onChange: (next: [number, number]) => void;
}) {
  const pct = (v: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0);
  // Both handles at the top end: the minimum goes on top, or it could not be dragged back down.
  const minOnTop = pct(lo) > 98;
  return (
    <div className={`dual-range relative h-6${disabled ? " opacity-40" : ""}`}>
      {/* Inset by half a handle, where the handles' centres travel. */}
      <div className="pointer-events-none absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line">
        <div className="absolute inset-y-0 rounded-full bg-brand" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
      </div>
      <input
        type="range" aria-label={`${label} minimum`} min={min} max={max} value={lo} disabled={disabled} style={{ zIndex: minOnTop ? 2 : 1 }}
        onChange={(e) => onChange([Math.min(+e.target.value, hi), hi])}
      />
      <input
        type="range" aria-label={`${label} maximum`} min={min} max={max} value={hi} disabled={disabled} style={{ zIndex: minOnTop ? 1 : 2 }}
        onChange={(e) => onChange([lo, Math.max(+e.target.value, lo)])}
      />
    </div>
  );
}
