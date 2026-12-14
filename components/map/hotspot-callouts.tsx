"use client";

import type { Point } from "@/lib/schema";
import { useStage } from "./map-stage";
import { dropIn, spread } from "./marker-layer";

export interface Callout {
  id: string;
  /** "Tower B · 120 units · 64 available": the name, then a quieter line. */
  text: string;
  /** Where the leader line starts: the shape's top (a tower's roof). */
  at: Point;
}

const LIFT = 56; // px from the roof up to the card's bottom edge
const SIZE = { w: 150, h: 44 };

/** scene.labelStyle "callout": each shape's name on a small card up in the
 *  sky, a thin line down to a dot on its roof, so the building itself stays
 *  clear. Cards open outwards from their lines; any that would still overlap step up. Hovering or focusing a card
 *  lights its shape; clicking opens it like the shape. Unscaled (`toScreen`). */
export function HotspotCallouts({ callouts, color, activeId, onActivate, onHover }: {
  callouts: Callout[];
  /** The dot's and the lit card's accent (scene.hotspotColor); default brand. */
  color?: string;
  activeId?: string | null;
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const { toScreen } = useStage();
  const tone = color ?? "var(--color-brand)";
  const roofs = callouts.map((c) => toScreen(c.at));
  // Cards open outwards: those on the left half of the group hang left of their
  // leader, the rest right, so neighbours' cards and lines stay apart.
  const order = roofs.map((_, i) => i).sort((a, b) => roofs[a].x - roofs[b].x);
  const side = roofs.map((_, i) => (callouts.length > 1 && order.indexOf(i) < callouts.length / 2 ? -1 : 1));
  // Cards are spread as boxes centred where they would sit; leaders stretch to fit.
  const cards = spread(roofs.map(({ x, y }, i) => ({ x: x + (side[i] * SIZE.w) / 2, y: y - LIFT - SIZE.h / 2, ...SIZE })));
  const enter = (e: { currentTarget: HTMLElement }) => onHover(e.currentTarget.dataset.id!);
  const leave = () => onHover(null);
  return (
    <>
      {callouts.map((c, i) => {
        const roof = roofs[i], card = cards[i];
        const lit = c.id === activeId;
        const [name, ...rest] = c.text.split(" · ");
        const bottom = card.y + SIZE.h / 2;
        return (
          <div key={c.id} className="pointer-events-none absolute inset-0 motion-safe:animate-pin-in" style={dropIn(i)}>
            {/* Leader: from the card down to the roof, ending in a ringed dot. */}
            <span aria-hidden className="absolute w-px -translate-x-1/2 bg-white/85 shadow-[0_0_3px_rgb(0_0_0/0.45)]" style={{ left: roof.x, top: bottom, height: Math.max(0, roof.y - bottom) }} />
            <span aria-hidden className="absolute size-2 -translate-1/2 rounded-full ring-[1.5px] ring-white shadow-[0_1px_3px_rgb(0_0_0/0.4)]" style={{ left: roof.x, top: roof.y, background: tone }} />
            <button
              type="button"
              data-id={c.id}
              aria-label={c.text}
              onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
              onPointerEnter={enter}
              onPointerLeave={leave}
              onFocus={enter}
              onBlur={leave}
              className={`pointer-events-auto absolute -translate-y-full rounded-control ${side[i] < 0 ? "-translate-x-full text-right" : "text-left"} bg-surface/95 px-3 py-1.5 whitespace-nowrap shadow-panel backdrop-blur-sm transition-transform duration-200 outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus ${lit ? "-translate-y-[calc(100%+3px)]" : ""}`}
              // The card's inner corner sits on the leader (rounded off there, so the line meets it square).
              style={{ left: roof.x, top: bottom, [side[i] < 0 ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: 0, boxShadow: lit ? `inset ${side[i] < 0 ? -3 : 3}px 0 0 ${tone}` : undefined }}
            >
              <span className="block text-xs leading-tight font-semibold text-ink">{name}</span>
              {rest.length > 0 && <span className="block text-[10.5px] leading-tight text-ink-muted">{rest.join(" · ")}</span>}
            </button>
          </div>
        );
      })}
    </>
  );
}
