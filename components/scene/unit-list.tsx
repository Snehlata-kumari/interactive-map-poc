"use client";

import { useEffect, useRef, useState } from "react";
import { formatValue } from "@/lib/project";
import type { Hotspot, Project } from "@/lib/schema";
import { cx } from "../ui";

type Sort = "name" | "low" | "high";

/** The scene's units as rows: name, kind and size, price and status. Follows
 *  the filters; pointing at a row lights its outline, a click does what a
 *  click on the map does. Units without a published price sort last. */
export function UnitList({ project, hotspots, colorBy, selected, onHover, onPick }: {
  project: Project;
  hotspots: Hotspot[];
  /** The category the dots follow, as on the map. */
  colorBy?: string;
  selected: string | null;
  onHover: (id: string | null) => void;
  onPick: (id: string) => void;
}) {
  const [sort, setSort] = useState<Sort>("name");
  const list = useRef<HTMLUListElement>(null);
  // Opened on the map: bring its row into view.
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const units = hotspots.filter((h) => h.values && Object.keys(h.values).length);
  /** The money value, and the first other one with a unit (the size). */
  const priceId = Object.keys(project.values ?? {}).find((id) => project.values![id].prefix);
  const price = (h: Hotspot) => (priceId ? h.values?.[priceId] : undefined);
  const name = (h: Hotspot) => h.info?.title ?? h.label ?? h.id;
  const sorted = [...units].sort((a, b) => {
    const [x, y] = [price(a), price(b)];
    if (sort !== "name" && x !== y) return x === undefined ? 1 : y === undefined ? -1 : sort === "low" ? x - y : y - x;
    return name(a).localeCompare(name(b), "en", { numeric: true });
  });
  const optionOf = (h: Hotspot, cat: string | undefined) => (cat ? project.categories?.[cat]?.options.find((o) => o.value === h.categories?.[cat]) : undefined);

  return (
    <div className="space-y-3 p-4">
      <div className="flex min-h-9 items-center justify-between gap-2 text-sm text-ink-muted">
        <p aria-live="polite">{units.length} {units.length === 1 ? "unit" : "units"}</p>
        {units.some((h) => price(h) !== undefined) && (
          <label className="flex items-center gap-1.5">
            <span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-8 rounded-control border border-line bg-surface px-2 text-sm text-ink">
              <option value="name">By name</option>
              <option value="low">Lowest price</option>
              <option value="high">Highest price</option>
            </select>
          </label>
        )}
      </div>
      {!units.length && <p className="text-sm text-ink-muted">No units match the filters.</p>}
      <ul ref={list} className="divide-y divide-line">
        {sorted.map((h) => {
          const status = optionOf(h, project.categories?.status ? "status" : colorBy);
          const kind = Object.keys(h.categories ?? {}).filter((c) => c !== "status").map((c) => optionOf(h, c)?.label).find(Boolean);
          const size = Object.entries(h.values ?? {}).flatMap(([id, v]) => (project.values?.[id]?.unit ? [formatValue(v, project.values[id])] : []))[0];
          const value = price(h);
          return (
            <li key={h.id} className="[contain-intrinsic-size:auto_60px] [content-visibility:auto]">
              <button
                type="button" data-id={h.id} aria-current={h.id === selected}
                onClick={(e) => onPick(e.currentTarget.dataset.id!)}
                onPointerEnter={(e) => onHover(e.currentTarget.dataset.id!)} onPointerLeave={() => onHover(null)}
                onFocus={(e) => onHover(e.currentTarget.dataset.id!)} onBlur={() => onHover(null)}
                className={cx("flex w-full items-center gap-3 rounded-control px-2 py-2.5 text-start hover:bg-surface-muted", h.id === selected && "bg-surface-muted")}
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: optionOf(h, colorBy)?.color ?? status?.color ?? "var(--color-line)" }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{name(h)}</span>
                  <span className="block truncate text-xs text-ink-muted">{[kind, size].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 text-end">
                  {value !== undefined && <span className="block text-sm font-medium tabular-nums">{formatValue(value, project.values![priceId!])}</span>}
                  {status && <span className="block text-xs text-ink-muted">{status.label}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
