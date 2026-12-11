"use client";

import type { ChangeEvent } from "react";
import { bounds, counts, EMPTY_FILTERS, isActive, isTicked, matches, NONE, toggleOption, without, type FilterState } from "@/lib/filters";
import { formatValue } from "@/lib/project";
import type { Hotspot, Project, Scene } from "@/lib/schema";
import { Button, Checkbox, SectionTitle } from "../ui";
import { SearchIcon } from "../ui/icons";
import { RangeSlider } from "../ui/range-slider";

/** The scene's configured filters (scene.filters): search, category
 *  checkboxes with counts (all ticked while nothing is filtered; untick to
 *  hide; every option unticked hides them all; only options some hotspot
 *  here has), and a min/max slider per range. Each filter reflects the
 *  others: an option's count is how many would show with it ticked, and a
 *  slider spans the values left by the other filters. The header button reads
 *  "Clear all" while everything shows (unticks every option, so no shapes
 *  show) and "Reset" once anything is filtered (everything back). */
export function FilterPanel({ project, scene, hotspots, value, onChange, shown }: {
  project: Project;
  scene: Scene;
  hotspots: Hotspot[];
  value: FilterState;
  onChange: (next: FilterState) => void;
  shown: number;
}) {
  const config = scene.filters ?? {};
  const toggle = (e: ChangeEvent<HTMLInputElement>) => {
    const [cat, option] = e.currentTarget.name.split(":");
    const options = present(project, hotspots, cat).map((o) => o.value);
    const next = toggleOption(value.categories[cat] ?? [], options, option, e.currentTarget.checked);
    onChange({ ...value, categories: { ...value.categories, [cat]: next } });
  };
  const checkable = (config.categories ?? []).filter((cat) => present(project, hotspots, cat).length);
  const clearAll = () => onChange({ ...EMPTY_FILTERS, categories: Object.fromEntries(checkable.map((cat) => [cat, [NONE]])) });
  const setRange = (id: string, range: [number, number], full: [number, number]) => {
    const ranges = { ...value.ranges };
    if (range[0] <= full[0] && range[1] >= full[1]) delete ranges[id];
    else ranges[id] = range;
    onChange({ ...value, ranges });
  };

  return (
    <div className="space-y-5 p-4">
      <div className="flex min-h-9 items-center justify-between">
        <p className="text-sm text-ink-muted" aria-live="polite">Showing {shown} of {hotspots.length}</p>
        {isActive(value)
          ? <Button variant="ghost" onClick={() => onChange(EMPTY_FILTERS)}>Reset</Button>
          : checkable.length > 0 && <Button variant="ghost" onClick={clearAll}>Clear all</Button>}
      </div>

      {config.search !== false && (
        <label className="flex h-9 items-center gap-2 rounded-control border border-line px-2.5 focus-within:border-brand">
          <SearchIcon />
          <input
            type="search" placeholder="Search by name or id" aria-label="Search" value={value.query}
            onChange={(e) => onChange({ ...value, query: e.target.value })}
            className="h-full flex-1 bg-transparent text-sm outline-none"
          />
        </label>
      )}

      {(config.categories ?? []).map((cat) => {
        const category = project.categories?.[cat];
        if (!category) return null;
        const n = counts(hotspots.filter((h) => matches(h, without(value, "categories", cat))), cat);
        return (
          <fieldset key={cat}>
            <SectionTitle>{category.label}</SectionTitle>
            {present(project, hotspots, cat).map((o) => (
              <Checkbox
                key={o.value} name={`${cat}:${o.value}`} label={o.label} color={o.color} count={n[o.value] ?? 0}
                checked={isTicked(value.categories[cat], o.value)} onChange={toggle}
              />
            ))}
          </fieldset>
        );
      })}

      {(config.ranges ?? []).map((id) => {
        const field = project.values?.[id];
        const all = bounds(hotspots, id);
        if (!field || !all || all[0] === all[1]) return null;
        // The values left under the other filters; none (or one) left → the slider rests, greyed.
        const left = bounds(hotspots.filter((h) => matches(h, without(value, "ranges", id))), id);
        const live = !!left && left[0] < left[1];
        const full = live ? left : all;
        const [lo, hi] = live ? clampRange(value.ranges[id] ?? full, full) : full;
        return (
          <fieldset key={id}>
            <SectionTitle>{field.label}</SectionTitle>
            <div className="flex justify-between text-xs tabular-nums text-ink-muted">
              <span>{formatValue(lo, field)}</span><span>{formatValue(hi, field)}</span>
            </div>
            <RangeSlider label={field.label} min={full[0]} max={full[1]} value={[lo, hi]} disabled={!live} onChange={(r) => setRange(id, r, full)} />
          </fieldset>
        );
      })}
    </div>
  );
}

/** A chosen range inside the span on offer (the whole span if they don't overlap). */
function clampRange([lo, hi]: [number, number], [min, max]: [number, number]): [number, number] {
  const a = Math.max(lo, min), b = Math.min(hi, max);
  return a <= b ? [a, b] : [min, max];
}

/** A category's options that at least one of `hotspots` has. */
function present(project: Project, hotspots: Hotspot[], cat: string) {
  const n = counts(hotspots, cat);
  return project.categories?.[cat]?.options.filter((o) => n[o.value]) ?? [];
}

/** Colour key for the category shapes are coloured by (the options used in
 *  the scene); with several `choices`, a "Status | Type" switch before it. */
export function Legend({ project, categoryId, hotspots, choices = [], onPick }: {
  project: Project;
  categoryId: string;
  hotspots: Hotspot[];
  choices?: string[];
  onPick?: (id: string) => void;
}) {
  const category = project.categories?.[categoryId];
  const options = present(project, hotspots, categoryId);
  if (!category || !options.length) return null;
  return (
    <ul className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs shadow-panel" aria-label={`${category.label} legend`}>
      {choices.length > 1 && onPick && (
        <li role="group" aria-label="Colour by" className="-ms-2 flex rounded-full bg-surface-muted p-0.5">
          {choices.map((c) => (
            <button
              key={c} type="button" data-c={c} aria-pressed={c === categoryId} onClick={(e) => onPick(e.currentTarget.dataset.c!)}
              className={c === categoryId ? "rounded-full bg-brand px-2.5 py-0.5 font-medium text-white" : "rounded-full px-2.5 py-0.5 text-ink-muted hover:text-ink"}
            >
              {project.categories?.[c]?.label ?? c}
            </button>
          ))}
        </li>
      )}
      {options.map((o) => (
        <li key={o.value} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: o.color }} aria-hidden />
          {o.label}
        </li>
      ))}
    </ul>
  );
}
