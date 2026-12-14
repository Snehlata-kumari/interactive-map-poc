"use client";

import type { Point } from "@/lib/schema";
import { useStage } from "./map-stage";
import { dropIn, pulseAt } from "./marker-layer";

export interface ZoneRing {
  id: string;
  label: string;
  at: Point;
}

/** scene.hotspotRings: a blinking marker at each zone's centre (a dot in the
 *  zone's colour with a white rim and a halo rippling out), its name in a
 *  quiet tag above it. Hovering or focusing the marker lights its zone and
 *  darkens the tag; clicking opens it like the zone itself. "Lakeside · MT05"
 *  shows the part after " · " lighter. Unscaled, placed with `toScreen`. */
export function ZoneRings({ rings, color, activeId, onActivate, onHover }: {
  rings: ZoneRing[];
  /** The marker's colour (scene.hotspotColor); default the brand colour. */
  color?: string;
  activeId?: string | null;
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const { toScreen } = useStage();
  const tone = color ?? "var(--color-brand)";
  const enter = (e: { currentTarget: HTMLElement }) => onHover(e.currentTarget.dataset.id!);
  const leave = () => onHover(null);
  return (
    <>
      {rings.map((r, i) => {
        const { x, y } = toScreen(r.at);
        const lit = r.id === activeId;
        const [name, ...rest] = r.label.split(" · ");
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
            // The button is the marker; its centre is the zone's centre.
            className="absolute grid size-8 -translate-1/2 place-items-center rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus motion-safe:animate-pin-in"
            style={{ left: x, top: y, ...dropIn(i) }}
          >
            {/* The name above the marker: small, regular weight, muted. */}
            <span
              className={`pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-full bg-surface/90 px-2.5 py-0.5 text-[11px] whitespace-nowrap shadow-panel backdrop-blur-sm transition-colors duration-200 ${lit ? "text-ink" : "text-ink-muted"}`}
            >
              {name}
              {rest.length > 0 && <span className="text-ink-muted/80"> · {rest.join(" · ")}</span>}
            </span>
            {/* A halo rippling out and a blinking dot (both still under reduced motion). */}
            <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded-full opacity-70 motion-safe:animate-pin-pulse" style={{ background: tone, ...pulseAt(i) }} />
            <span
              aria-hidden
              className={`relative size-3.5 rounded-full shadow-[0_2px_6px_rgb(0_0_0/0.4)] ring-[3px] ring-white transition-transform duration-200 motion-safe:animate-pulse ${lit ? "scale-125" : ""}`}
              style={{ background: tone }}
            />
          </button>
        );
      })}
    </>
  );
}
