"use client";

import { useEffect } from "react";
import { Button, Chip, PANEL, cx } from "../ui";
import { TourIcon, ZoomOutIcon } from "../ui/icons";

/** "Explore Plan" on a floor: the unit fills the screen, its key facts stay
 *  in a panel and the bottom bar offers Zoom Out (also Esc) and Enter VR. */
export function UnitExplore({ title, subtitle, chips, rows, side = "right", onZoomOut, onVr }: {
  title: string;
  subtitle?: string;
  chips: { key: string; label: string; color?: string }[];
  rows: { label: string; value: string }[];
  /** Where the facts sit: the details card's side (project.ui). */
  side?: "left" | "right";
  onZoomOut: () => void;
  /** Opens the unit's tour; omitted when it has none. */
  onVr?: () => void;
}) {
  useEffect(() => {
    // A modal on top (the VR viewer) takes Esc first.
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[aria-modal="true"]') && onZoomOut();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onZoomOut]);

  return (
    <>
      <section aria-label={title} className={cx(PANEL, "absolute", side === "left" ? "start-16" : "end-16", "top-20 z-20 hidden w-72 space-y-3 p-4 sm:block")}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {chips.length > 0 && <div className="flex flex-wrap gap-1.5">{chips.map((c) => <Chip key={c.key} color={c.color}>{c.label}</Chip>)}</div>}
        <dl className="divide-y divide-line rounded-control border border-line px-3 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between gap-4 py-1.5">
              <dt className="text-ink-muted">{r.label}</dt>
              <dd className="text-end font-medium">{r.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="absolute inset-x-0 bottom-16 z-20 flex justify-center gap-2 px-4">
        <Button className="min-w-36" onClick={onZoomOut}><ZoomOutIcon /> Zoom Out</Button>
        {onVr && <Button variant="primary" className="min-w-36" onClick={onVr}><TourIcon /> Enter VR</Button>}
      </div>
    </>
  );
}
