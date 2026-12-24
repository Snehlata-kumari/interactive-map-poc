"use client";

import Image from "next/image";
import { builtinName, iconSrc } from "@/contract/icons.ts";
import type { Marker, MarkerCategory, Point } from "@/lib/schema";
import { PANEL, cx } from "../ui";
import { DestinationPin } from "./destination-pin";
import { useStage } from "./map-stage";

/** Length (px) of the line from a pin's label down to its point. */
const STEM = 18;

/** Pins drop in one after another, and their pulses are out of step, so the
 *  map doesn't blink in unison. */
export const dropIn = (i: number) => ({
  animationDelay: `${Math.min(i, 12) * 60}ms`,
});
export const pulseAt = (i: number) => ({
  animationDelay: `${((i * 0.37) % 2.4).toFixed(2)}s`,
});

/** The icon disc's size (px) where the group doesn't say. */
const DISC = { label: 22, badge: 34, glyph: 30, dot: 24 };

/** A pin's icon on its disc: an SVG or built-in symbol drawn inside it
 *  (`glyph` = its share of the disc), any other image filling it as a photo. */
function PinImage({ icon, size, glyph, className, fallback }: { icon?: string; size: number; glyph: number; className?: string; fallback?: string }) {
  if (!icon) return fallback;
  const drawn = builtinName(icon) !== null || /\.svg($|\?)/.test(icon);
  const px = drawn ? Math.round(size * glyph) : size;
  // Files of this site go through the optimizer; SVGs and other sites' images don't.
  if (drawn || !icon.startsWith("/"))
    // eslint-disable-next-line @next/next/no-img-element -- see above
    return <img src={iconSrc(icon)} alt="" className={cx(!drawn && "rounded-full object-cover", className)} style={{ width: px, height: px }} />;
  return <Image src={icon} alt="" width={px} height={px} sizes={`${px}px`} className="rounded-full object-cover" style={{ width: px, height: px }} />;
}

/** Fixed-size pins (schools, malls…) placed with `toScreen`, so they stay
 *  readable at any zoom. Clicking one opens its card or zooms into `link`. */
export function MarkerLayer({
  markers,
  categories = {},
  selectedId,
  onActivate,
}: {
  markers: Marker[];
  /** The project's markerCategories: pin colour, compact pins. */
  categories?: Record<string, MarkerCategory>;
  selectedId?: string | null;
  onActivate: (id: string) => void;
}) {
  const { toScreen } = useStage();
  // A destination callout's card is about this big, standing on a 30px leader above
  // its point. Of centred / opening right / opening left, take the side whose card
  // covers the fewest other pins (their glyph and label, or a callout's dot),
  // and never one that leaves the stage on the left.
  const sideFor = (m: Marker, x: number, y: number): "center" | "right" | "left" => {
    const w = Math.max(m.label.length * 8.5, (m.callout?.subtitle?.length ?? 0) * 6.3) + 90;
    const top = y - 135, bottom = y - 30;
    const others = markers.filter((o) => o !== m).map((o) => {
      const p = toScreen(o.point);
      return o.callout ? [p.x - 8, p.y - 8, p.x + 8, p.y + 8] : [p.x - 18, p.y - 18, p.x + 18, p.y + 32];
    });
    const sides = { center: x - w / 2, right: x - 32, left: x - w + 32 } as const;
    let best: keyof typeof sides = "center", score = Infinity;
    for (const side of ["center", "right", "left"] as const) {
      const l = sides[side], r = l + w;
      const hits = others.filter(([a, b, c, d]) => a < r && c > l && b < bottom && d > top).length + (l < 0 ? 10 : 0);
      if (hits < score) { best = side; score = hits; }
    }
    return best;
  };
  return (
    <>
      {markers.map((m, i) => {
        const { x, y } = toScreen(m.point);
        const cat = m.category ? categories[m.category] : undefined;
        const icon = m.icon ?? cat?.icon;
        const look = m.style ?? cat?.style ?? (cat?.landmark ? "glyph" : cat?.compact ? "dot" : "label");
        const size = cat?.size ?? DISC[look];
        const color = m.color ?? cat?.color;
        const pulse = cat?.pulse ?? (look === "label" || look === "dot" || !!m.link);
        if (m.callout && m.link)
          return (
            <DestinationPin key={m.id} marker={{ ...m, callout: m.callout }} category={cat} x={x} y={y} side={sideFor(m, x, y)} selected={m.id === selectedId} index={i} onActivate={onActivate} />
          );
        // The icon with the name under it: a see-through disc (glyph) or one in the group's colour (badge).
        if (look === "badge" || (look === "glyph" && icon))
          return (
            <button
              key={m.id}
              type="button"
              data-id={m.id}
              onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
              aria-pressed={m.id === selectedId}
              aria-label={cat ? `${m.label} (${cat.label})` : m.label}
              className="group absolute flex w-26 -translate-x-1/2 flex-col items-center motion-safe:animate-pin-in"
              // The name stays clear of a big disc, its ring and its growth when picked.
              style={{ left: x, top: y - size / 2, gap: look === "badge" ? 4 + size / 20 : 2, ...dropIn(i) }}
            >
              {/* A landmark that opens the next step glows, so it reads as the way in. */}
              {pulse && (
                <span aria-hidden className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 rounded-full motion-safe:animate-pin-pulse" style={{ width: size, height: size, background: color ?? "var(--color-brand)", ...pulseAt(i) }} />
              )}
              <span
                className={cx(
                  "relative grid shrink-0 place-items-center rounded-full transition-[scale,background-color] group-hover:scale-110",
                  look === "badge" ? "shadow-panel ring-2 ring-white" : "bg-ink/35 ring-1 ring-white/25 backdrop-blur-[2px] group-hover:bg-ink/55",
                  m.id === selectedId && (look === "badge" ? "scale-110 ring-4" : "scale-110 bg-ink/60 ring-2 ring-white"),
                )}
                style={{ width: size, height: size, ...(look === "badge" ? { background: color ?? "var(--color-brand)" } : color ? { boxShadow: `0 0 0 3px ${color}55` } : {}) }}
              >
                <PinImage icon={icon} size={size} glyph={0.6} className={look === "glyph" ? "drop-shadow-[0_1px_2px_rgb(0_0_0/0.6)]" : undefined} fallback={(cat?.label ?? m.label).charAt(0)} />
              </span>
              <span className="text-center text-[8.5px] leading-tight font-bold tracking-wider text-white uppercase [text-shadow:0_1px_3px_rgb(0_0_0/0.85),0_0_8px_rgb(0_0_0/0.5)]">
                {m.label}
              </span>
            </button>
          );
        if (look === "dot")
          return (
            <button
              key={m.id}
              type="button"
              data-id={m.id}
              onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
              aria-pressed={m.id === selectedId}
              aria-label={cat ? `${m.label} (${cat.label})` : m.label}
              title={m.label}
              className={cx(
                "absolute isolate grid -translate-1/2 place-items-center rounded-full text-[10px] font-bold text-white shadow-panel ring-2 ring-white transition-[scale,box-shadow] hover:scale-125 motion-safe:animate-pin-in",
                m.id === selectedId && "scale-125 ring-brand",
              )}
              style={{
                left: x,
                top: y,
                width: size,
                height: size,
                background: color ?? "var(--color-brand)",
                ...dropIn(i),
              }}
            >
              {pulse && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 rounded-full motion-safe:animate-pin-pulse"
                  style={{
                    background: color ?? "var(--color-brand)",
                    ...pulseAt(i),
                  }}
                />
              )}
              <PinImage icon={icon} size={size} glyph={0.67} fallback={(cat?.label ?? m.label).charAt(0)} />
            </button>
          );
        return (
          <button
            key={m.id}
            type="button"
            data-id={m.id}
            onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
            aria-pressed={m.id === selectedId}
            className={cx(
              PANEL,
              "absolute flex -translate-x-1/2 -translate-y-full items-center gap-1.5 rounded-full py-1 ps-1 pe-3 text-xs font-semibold whitespace-nowrap transition-transform hover:-translate-y-[calc(100%+3px)] hover:bg-surface-muted motion-safe:animate-pin-in",
              m.id === selectedId && "ring-2 ring-brand",
            )}
            style={{ left: x, top: y - STEM, ...dropIn(i) }}
          >
            {/* Stem from the pill down to the exact point, with a dot on it. */}
            <span
              aria-hidden
              className="pointer-events-none absolute top-full left-1/2 w-0.5 -translate-x-1/2 bg-ink/80 ring-1 ring-surface/80"
              style={{ height: STEM }}
            >
              <span
                className="absolute bottom-0 left-1/2 size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-brand ring-2 ring-surface"
                style={color ? { background: color } : undefined}
              >
                {pulse && (
                  <span
                    className="absolute inset-0 rounded-full bg-inherit motion-safe:animate-pin-pulse"
                    style={pulseAt(i)}
                  />
                )}
              </span>
            </span>
            <span
              className="grid shrink-0 place-items-center rounded-full bg-brand text-white"
              style={{ width: size, height: size, ...(color && { background: color }) }}
            >
              <PinImage icon={icon} size={size} glyph={0.64} />
            </span>
            {m.label}
          </button>
        );
      })}
    </>
  );
}

/** The hovered/focused hotspot's name (and a second line), above its centroid. */
export function Tooltip({
  text,
  sub,
  at,
  lift = 8,
}: {
  text: string;
  sub?: string;
  at: Point;
  /** Gap (px) between the point and the tooltip: more over a ring marker. */
  lift?: number;
}) {
  const { toScreen } = useStage();
  const { x, y } = toScreen(at);
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-control bg-ink/90 px-2.5 py-1 text-center text-xs font-medium whitespace-nowrap text-white shadow-panel"
      style={{ left: x, top: y - lift }}
    >
      {text}
      {sub && (
        <span className="block text-[11px] font-normal text-white/75">
          {sub}
        </span>
      )}
    </div>
  );
}

/** Always-visible name tags at hotspot centroids (scene.showLabels). Not
 *  interactive: the polygon under each one is the button. */
export function HotspotLabels({
  labels,
}: {
  labels: { id: string; text: string; at: Point }[];
}) {
  const { toScreen } = useStage();
  const spots = spread(
    labels.map((l) => ({ ...toScreen(l.at), ...labelSize(l.text) })),
  );
  return (
    <>
      {labels.map((l, i) => {
        const { x, y } = spots[i];
        // "Master Bedroom · 3.80 × 4.10 m": name, then the rest on a smaller line.
        const [name, ...rest] = l.text.split(" · ");
        return (
          <span
            key={l.id}
            aria-hidden
            className="pointer-events-none absolute -translate-1/2 rounded-control bg-surface/95 px-2.5 py-1 text-center text-[11px] leading-tight font-semibold whitespace-nowrap shadow-panel"
            style={{ left: x, top: y }}
          >
            <span className="block tracking-wide uppercase">{name}</span>
            {rest.length > 0 && (
              <span className="block text-[10px] font-normal text-ink-muted">
                {rest.join(" · ")}
              </span>
            )}
          </span>
        );
      })}
    </>
  );
}

/** A label's rough size in px (11px uppercase name, an optional second line). */
export function labelSize(text: string) {
  const [name, ...rest] = text.split(" · ");
  return {
    w: Math.max(name.length * 7.2, rest.join(" · ").length * 5.6) + 22,
    h: rest.length ? 36 : 22,
  };
}

/** Labels that would overlap move up, clear of the one in the way (two close
 *  towers keep both names readable). Lowest first, so names stay near their shapes. */
export function spread(
  boxes: { x: number; y: number; w: number; h: number }[],
) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y);
  const out = boxes.map((b) => ({ ...b }));
  const placed: number[] = [];
  for (const i of order) {
    const me = out[i];
    for (let moved = true, n = 0; moved && n < 20; n++) {
      moved = false;
      for (const j of placed) {
        const o = out[j];
        if (
          Math.abs(me.x - o.x) < (me.w + o.w) / 2 + 4 &&
          Math.abs(me.y - o.y) < (me.h + o.h) / 2 + 4
        ) {
          me.y = o.y - (me.h + o.h) / 2 - 4;
          moved = true;
        }
      }
    }
    placed.push(i);
  }
  return out;
}
