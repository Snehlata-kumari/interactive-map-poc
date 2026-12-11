"use client";

import type { Point } from "@/lib/schema";
import { useStage } from "./map-stage";
import { dropIn, pulseAt } from "./marker-layer";

export interface ZoneRing {
  id: string;
  label: string;
  at: Point;
}

/** scene.hotspotRings: a pulsing red ring at each zone's centre, its name under
 *  it (red reads on any photo; the zone's own colour is scene.hotspotColor).
 *  Hovering or focusing a ring lights its zone (the shape appears); clicking
 *  opens it like the zone itself. Unscaled, placed with `toScreen`. */
export function ZoneRings({ rings, color = "#e11d1d", activeId, onActivate, onHover }: {
  rings: ZoneRing[];
  color?: string;
  activeId?: string | null;
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const { toScreen } = useStage();
  const enter = (e: { currentTarget: HTMLElement }) => onHover(e.currentTarget.dataset.id!);
  const leave = () => onHover(null);
  return (
    <>
      {rings.map((r, i) => {
        const { x, y } = toScreen(r.at);
        const lit = r.id === activeId;
        return (
          <button
            key={r.id}
            type="button"
            data-id={r.id}
            aria-label={r.label}
            onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
            onPointerEnter={enter}
            onPointerLeave={leave}
            onFocus={enter}
            onBlur={leave}
            className="absolute grid size-14 -translate-1/2 place-items-center rounded-full motion-safe:animate-pin-in"
            style={{ left: x, top: y, ...dropIn(i) }}
          >
            {/* Two red halos rippling outwards, out of step, so the spot is never still. */}
            <span aria-hidden className="pointer-events-none absolute inset-2 rounded-full opacity-70 motion-safe:animate-pin-pulse" style={{ background: color, ...pulseAt(i) }} />
            <span aria-hidden className="pointer-events-none absolute inset-2 rounded-full opacity-70 motion-safe:animate-pin-pulse" style={{ background: color, animationDelay: `${(i * 0.37 + 1.2) % 2.4}s` }} />
            {/* The ring: thick red band with a white edge, a white centre dot. */}
            <span
              aria-hidden
              className={`relative grid size-10 place-items-center rounded-full border-[5px] bg-white/30 shadow-[0_4px_14px_rgb(0_0_0/0.45)] ring-2 ring-white transition-transform duration-200 ${lit ? "scale-125" : ""}`}
              style={{ borderColor: color }}
            >
              <span className="size-3 rounded-full bg-white shadow-[0_0_0_2px_rgb(0_0_0/0.15)]" />
            </span>
            <span
              className="pointer-events-none absolute top-full mt-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide whitespace-nowrap text-white uppercase shadow-[0_4px_14px_rgb(0_0_0/0.35)] ring-2 ring-white"
              style={{ background: color }}
            >
              {r.label}
            </span>
          </button>
        );
      })}
    </>
  );
}
