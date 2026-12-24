"use client";

import Link from "next/link";
import { useEffect, useRef, type ChangeEvent } from "react";
import type { Marker, MarkerCategory } from "@/lib/schema";
import { PANEL, cx } from "../ui";

/** Floors of a building, top first (vertical picker). Its parent caps the
 *  height (a flex column): the "Floor" heading stays put and only the list
 *  under it scrolls, with no scrollbar (it would square the panel's corners)
 *  and soft fades at its ends to show there is more. */
export function FloorPicker({ floors, current }: {
  floors: { id: string; floor: number; href: string }[];
  current?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  // A long list scrolls: bring the open floor into view (only the list moves, not the page).
  useEffect(() => {
    const el = list.current;
    const link = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && link) el.scrollTop = link.offsetTop - (el.clientHeight - link.offsetHeight) / 2;
  }, [current]);
  if (floors.length < 2) return null;
  // Many floors: shorter rows, so a tall tower's list still fits the screen.
  const compact = floors.length > 12;
  return (
    <nav aria-label="Floors" data-no-pan className={cx(PANEL, "pointer-events-auto flex min-h-0 w-12 flex-col overflow-hidden")}>
      <span className="shrink-0 border-b border-line py-1.5 text-center text-[10px] font-semibold tracking-wide text-ink-muted uppercase">Floor</span>
      <div
        ref={list}
        className={cx(
          "relative flex min-h-0 flex-col items-center overflow-y-auto overscroll-contain px-1.5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(transparent,#000_10px,#000_calc(100%-10px),transparent)]",
          compact ? "gap-0.5" : "gap-1",
        )}
      >
        {floors.map((f) => (
          <Link
            key={f.id}
            href={f.href}
            aria-current={f.id === current ? "page" : undefined}
            aria-label={`Floor ${f.floor}`}
            className={cx("grid w-8 shrink-0 place-items-center rounded-control font-semibold tabular-nums", compact ? "h-6 text-[11px]" : "h-8 text-xs", f.id === current ? "bg-brand text-white" : "hover:bg-surface-muted")}
          >
            {f.floor === 0 ? "G" : f.floor}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Day / Night (or any) alternative images of the scene. */
export function ViewSwitch({ views, value, onChange }: {
  views: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label="View" className={cx(PANEL, "pointer-events-auto flex gap-1 rounded-full p-1")}>
      {views.map((v) => (
        <button
          key={v.id}
          type="button"
          role="radio"
          aria-checked={v.id === value}
          data-id={v.id}
          onClick={(e) => onChange(e.currentTarget.dataset.id!)}
          className={cx("h-8 rounded-full px-4 text-xs font-semibold", v.id === value ? "bg-brand text-white" : "hover:bg-surface-muted")}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

/** Show/hide marker groups (Landmarks, Malls, Pools…) with counts. */
export function MarkerBar({ always, markers, categories, hidden, onChange }: {
  /** Shown for a single category too (scene.markerFilter: true). */
  always?: boolean;
  markers: Marker[];
  categories: Record<string, MarkerCategory>;
  hidden: string[];
  onChange: (hidden: string[]) => void;
}) {
  const used = Object.keys(categories).filter((c) => markers.some((m) => m.category === c));
  if (used.length < (always ? 1 : 2)) return null;
  const toggle = (e: ChangeEvent<HTMLInputElement>) => {
    const id = e.currentTarget.name;
    onChange(e.currentTarget.checked ? hidden.filter((h) => h !== id) : [...hidden, id]);
  };
  return (
    <fieldset className={cx(PANEL, "pointer-events-auto flex max-w-full gap-1 overflow-x-auto rounded-full p-1")}>
      <legend className="sr-only">Show on map</legend>
      <button
        type="button"
        onClick={() => onChange(hidden.length ? [] : used)}
        className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold hover:bg-surface-muted"
      >
        {hidden.length ? "Show all" : "Hide all"}
      </button>
      {used.map((c) => {
        const on = !hidden.includes(c);
        const n = markers.filter((m) => m.category === c).length;
        return (
          <label key={c} className={cx("flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium has-focus-visible:outline-2 has-focus-visible:outline-focus", on ? "bg-surface-muted" : "text-ink-muted opacity-60")}>
            <input type="checkbox" name={c} checked={on} onChange={toggle} className="sr-only" />
            <span className="size-2.5 rounded-full" style={{ background: categories[c].color ?? "var(--color-brand)" }} aria-hidden />
            {categories[c].label}
            <span className="tabular-nums text-ink-muted">{n}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** The same place from other sides ("Change View"): links to sibling scenes. */
export function AngleSwitch({ angles }: { angles: { label: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label="Change view" className={cx(PANEL, "pointer-events-auto flex max-w-full gap-1 overflow-x-auto rounded-full p-1")}>
      {angles.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.current ? "page" : undefined}
          className={cx("flex h-8 shrink-0 items-center rounded-full px-4 text-xs font-semibold", a.current ? "bg-brand text-white" : "hover:bg-surface-muted")}
        >
          {a.label}
        </Link>
      ))}
    </nav>
  );
}
