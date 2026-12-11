/** Filter state and matching for a scene's hotspots. */
import type { Hotspot } from "./schema";

export interface FilterState {
  /** Category id → selected values (empty = all ticked, doesn't filter; [NONE] = all unticked, nothing matches). */
  categories: Record<string, string[]>;
  /** Value id → [min, max]. */
  ranges: Record<string, [number, number]>;
  query: string;
}

/** The selection with every option unticked: nothing matches, so no shapes show. */
export const NONE = "\u0000none";

/** A category's selection after ticking/unticking `option`, shown as all
 *  ticked while it is empty ("any"). All ticked again → back to any. */
export function toggleOption(selected: string[], options: string[], option: string, on: boolean): string[] {
  const base = selected.length ? selected.filter((v) => v !== NONE) : options;
  const next = on ? [...new Set([...base, option])] : base.filter((v) => v !== option);
  if (options.every((o) => next.includes(o))) return [];
  return next.length ? next : [NONE];
}

/** Whether an option shows ticked (an empty selection means all). */
export const isTicked = (selected: string[] | undefined, option: string) => !selected?.length || selected.includes(option);

export const EMPTY_FILTERS: FilterState = { categories: {}, ranges: {}, query: "" };

export const isActive = (f: FilterState) =>
  !!f.query.trim() || Object.values(f.categories).some((v) => v.length) || Object.keys(f.ranges).length > 0;

export function matches(h: Hotspot, f: FilterState): boolean {
  for (const [cat, selected] of Object.entries(f.categories))
    if (selected.length && (selected.includes(NONE) || !selected.includes(h.categories?.[cat] ?? ""))) return false;
  for (const [id, [min, max]] of Object.entries(f.ranges)) {
    const v = h.values?.[id];
    if (v === undefined || v < min || v > max) return false;
  }
  const q = f.query.trim().toLowerCase();
  return !q || h.id.toLowerCase().includes(q) || !!h.label?.toLowerCase().includes(q);
}

/** The filters minus one category or range: what that filter's counts and
 *  slider ends are worked out under, so each filter reflects all the others. */
export function without(f: FilterState, kind: "categories" | "ranges", id: string): FilterState {
  const rest = { ...f[kind] };
  delete rest[id];
  return { ...f, [kind]: rest };
}

/** [min, max] of a value over hotspots, or null when none has it. */
export function bounds(hotspots: Hotspot[], id: string): [number, number] | null {
  const vs = hotspots.map((h) => h.values?.[id]).filter((v): v is number => typeof v === "number");
  return vs.length ? [Math.min(...vs), Math.max(...vs)] : null;
}

/** How many hotspots have each value of a category. */
export function counts(hotspots: Hotspot[], cat: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const h of hotspots) {
    const v = h.categories?.[cat];
    if (v) out[v] = (out[v] ?? 0) + 1;
  }
  return out;
}
