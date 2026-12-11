"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Media, Project, Scene } from "@/lib/schema";
import { Pano } from "../media/pano";
import { IconButton, PANEL, cx } from "../ui";
import { ChevronIcon, CloseIcon, ExpandIcon } from "../ui/icons";
import { TopBar } from "./top-bar";

const room = (m: Media) => m.label?.split(" · ").at(-1) ?? m.label ?? "Room";

/** A unit's VR as ICTReD shows it: the 360° room fills the screen under the
 *  scene's own breadcrumb (… › Floor › Unit › Room), the unit's facts in a
 *  panel that folds away, its rooms as buttons at the bottom; rooms connect
 *  through their doorways (`links`). Esc or the Unit crumb return to the
 *  unit, the Floor crumb to the floor. */
export function TourView({ project, chain, items, start, unit, subtitle, facts, onClose, onFloor }: {
  project: Project;
  chain: Scene[];
  /** The unit's media; only its tours are shown. */
  items: Media[];
  start: number;
  unit: string;
  subtitle?: string;
  facts: { label: string; value: string }[];
  onClose: () => void;
  onFloor: () => void;
}) {
  const [i, setI] = useState(start);
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const tours = items.flatMap((m, k) => (m.type === "tour" ? [k] : []));
  const item = items[i];

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.fullscreenElement && onClose();
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("keydown", esc); opener?.focus(); };
  }, [onClose]);

  // Doorways: the rooms (items) the current room's `links` name, by label.
  const doors = useMemo(() => (items[i]?.links ?? []).flatMap((l) => {
    const k = items.findIndex((m) => m.label === l.to);
    return k < 0 ? [] : [{ k, label: room(items[k]), yaw: l.yaw, pitch: l.pitch ?? -20 }];
  }), [items, i]);
  const walk = useCallback((n: number) => setI(doors[n].k), [doors]);
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : ref.current?.requestFullscreen());
  if (!item) return null;

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${unit}: ${room(item)}`} tabIndex={-1} className="fixed inset-0 z-40 bg-black outline-none">
      <Pano key={i} src={item.src} label={room(item)} yaw={item.yaw} links={doors} onLink={walk} />
      <TopBar
        project={project} chain={chain} onScene={onFloor} onUp={onClose}
        steps={[{ label: unit, onClick: onClose }, { label: room(item) }]}
      />
      <section aria-label={unit} className={cx(PANEL, "absolute start-4 top-18 z-10 w-64 overflow-hidden")}>
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-baseline justify-between gap-2 px-4 py-3 text-start">
          <span className="text-base font-semibold">{unit}</span>
          <span className="flex items-center gap-1 text-sm text-ink-muted">
            {subtitle}
            <span className={cx("transition-transform", open ? "-rotate-90" : "rotate-90")}><ChevronIcon /></span>
          </span>
        </button>
        {open && (
          <dl className="mx-3 mb-3 divide-y divide-line rounded-control border border-line px-3 text-sm">
            {facts.map((f) => (
              <div key={f.label} className="flex justify-between gap-4 py-1.5">
                <dt className="text-ink-muted">{f.label}</dt>
                <dd className="text-end font-medium">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
      <div className="absolute end-4 bottom-4 z-10 flex flex-col gap-2">
        <IconButton label="Full screen" onClick={fullscreen}><ExpandIcon /></IconButton>
        <IconButton label={`Back to ${unit}`} onClick={onClose}><CloseIcon /></IconButton>
      </div>
      {tours.length > 1 && (
        <nav aria-label="Rooms" className="absolute inset-x-16 bottom-4 z-10 flex justify-center gap-2 overflow-x-auto">
          {tours.map((k) => (
            <button
              key={k} type="button" data-k={k} aria-current={k === i} onClick={(e) => setI(Number(e.currentTarget.dataset.k))}
              className={cx("h-9 shrink-0 rounded-control px-4 text-sm font-medium shadow-panel transition-colors", k === i ? "bg-brand text-white" : cx(PANEL, "text-ink hover:bg-surface-muted"))}
            >
              {room(items[k])}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
