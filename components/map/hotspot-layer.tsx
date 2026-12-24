"use client";

import type { KeyboardEvent, MouseEvent } from "react";
import type { Hotspot } from "@/lib/schema";

export interface DrawnHotspot extends Hotspot {
  color: string;
  /** `color` is its own (hotspot.color), so it also wins over the scene's tint. */
  own?: boolean;
  /** Filtered out: drawn faint and not focusable. */
  dimmed?: boolean;
}

/** Clickable SVG polygons over the image (viewBox = image percentages, so
 *  they scale with the map). Each is a focusable button named by its label;
 *  hover/focus highlights it and reports it for the tooltip. */
export function HotspotLayer({ hotspots, style: sceneStyle = "fill", tint, reveal, opacity, blink, activeId, selectedId, onActivate, onHover }: {
  hotspots: DrawnHotspot[];
  style?: "fill" | "outline" | "hidden" | "invisible";
  /** Colour for "outline" zones (light fill, deeper when lit); default white outlines. */
  tint?: string;
  /** Shapes stay invisible (still hoverable) until lit: scene.hotspotRings,
   *  unless `opacity` is given (then zones show at rest, as it says). */
  reveal?: boolean;
  /** Fill opacity at rest and when hovered/selected (default 0.45 / 0.7; outline rests at 0), and
   *  the resting outline's opacity in "fill" style (default 0.9; lower it for dense shapes). */
  opacity?: { rest: number; lit: number; stroke?: number };
  /** scene.hotspotBlink: shapes at rest fade in and out (not under reduced motion). */
  blink?: boolean;
  activeId?: string | null;
  selectedId?: string | null;
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const idOf = (e: { currentTarget: Element }) => e.currentTarget.getAttribute("data-id")!;
  const click = (e: MouseEvent<SVGPolygonElement>) => onActivate(idOf(e));
  const key = (e: KeyboardEvent<SVGPolygonElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onActivate(idOf(e));
  };
  const enter = (e: { currentTarget: Element }) => onHover(idOf(e));
  const leave = () => onHover(null);

  const filtered = hotspots.some((h) => h.dimmed);
  const hide = reveal && !opacity;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
      {hotspots.map((h) => {
        const lit = h.id === activeId || h.id === selectedId;
        const style = h.style ?? sceneStyle;
        // A tinted zone (ICTReD's towers): a soft wash over the building, a faint
        // thin edge, deeper when lit. Otherwise coloured plots or white outlines.
        const zone = !!tint && style === "outline";
        // A tint also colours "hidden" shapes (e.g. white floors shown on hover).
        const color = !h.own && tint && (zone || style === "hidden") ? tint : h.color;
        // While a filter is on, the matches fill deeper so they stand out on a busy photo.
        const rest = hide ? 0 : style === "fill" ? (opacity?.rest ?? (filtered ? 0.62 : 0.45)) : zone ? (opacity?.rest ?? 0.3) : 0;
        const edge = hide && !lit ? 0 : zone ? (lit ? 0.95 : (opacity?.stroke ?? 0.45)) : lit || style === "outline" ? 1 : style === "fill" ? (opacity?.stroke ?? 0.9) : 0;
        return (
          <polygon
            key={h.id}
            data-id={h.id}
            points={h.points.map((p) => p.join(",")).join(" ")}
            role="button"
            tabIndex={h.dimmed ? -1 : 0}
            aria-label={h.label ?? h.id}
            aria-pressed={h.id === selectedId}
            className={`hotspot cursor-pointer transition-[fill-opacity,stroke-opacity] duration-200 ${blink && !lit && !h.dimmed ? "motion-safe:animate-hotspot-blink" : ""}`}
            vectorEffect="non-scaling-stroke"
            fill={color}
            fillOpacity={style === "invisible" ? 0 : h.dimmed ? 0.08 : lit ? (zone ? (opacity?.lit ?? 0.55) : (opacity?.lit ?? 0.7)) : rest}
            stroke={style === "fill" || zone ? color : "#fff"}
            strokeOpacity={style === "invisible" ? 0 : h.dimmed ? 0.2 : edge}
            strokeWidth={zone ? (lit ? 2 : 1.25) : lit ? 2.5 : 1.25}
            strokeLinejoin="round"
            style={{ pointerEvents: h.dimmed ? "none" : "auto" }}
            onClick={click}
            onKeyDown={key}
            onPointerEnter={enter}
            onPointerLeave={leave}
            onFocus={enter}
            onBlur={leave}
          />
        );
      })}
    </svg>
  );
}
