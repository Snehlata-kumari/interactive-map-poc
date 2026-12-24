"use client";

import Image from "next/image";
import type { Marker, MarkerCategory } from "@/lib/schema";
import { cx } from "../ui";
import { ChevronIcon } from "../ui/icons";
import { pulseAt } from "./marker-layer";

/** marker.callout: a destination drawn as a rich callout. A frosted card
 *  (a photo of the place, its name, a subtitle and a call to action) stands on
 *  a leader line that flows down to a rippling dot on the exact spot, so the
 *  place reads as somewhere you can go, not another point of interest. With
 *  another pin where the card would be, it opens to the other side (`side`). */
export function DestinationPin({ marker, category, x, y, selected, index, onActivate, side = "center" }: {
  marker: Marker & { callout: NonNullable<Marker["callout"]> };
  category?: MarkerCategory;
  x: number;
  y: number;
  selected: boolean;
  /** Its place among the markers: staggers the drop-in and the ripples. */
  index: number;
  onActivate: (id: string) => void;
  side?: "center" | "right" | "left";
}) {
  const color = marker.color ?? category?.color ?? "var(--color-brand)";
  const { image, subtitle, cta = "Explore" } = marker.callout;
  // Off-centre, the leader drops from under the photo (32px in from that end).
  const edge = side === "right" ? "ms-[31px]" : side === "left" ? "me-[31px]" : "";
  return (
    <button
      type="button"
      data-id={marker.id}
      onClick={(e) => onActivate(e.currentTarget.dataset.id!)}
      aria-pressed={selected}
      aria-label={`${marker.label}${subtitle ? `, ${subtitle}` : ""}: ${cta}`}
      className={cx(
        "group absolute z-10 flex -translate-y-[calc(100%-6px)] flex-col motion-safe:animate-pin-in",
        side === "center" && "-translate-x-1/2 items-center",
        side === "right" && "-translate-x-[32px] items-start",
        side === "left" && "-translate-x-[calc(100%-32px)] items-end",
      )}
      style={{ left: x, top: y, animationDelay: `${Math.min(index, 12) * 60}ms` }}
    >
      <span
        className={cx(
          "flex items-center gap-2.5 rounded-[14px] bg-surface/95 p-1.5 pe-3 text-start whitespace-nowrap shadow-[0_10px_30px_rgb(0_0_0/0.35)] ring-1 ring-black/5 backdrop-blur-md transition-transform duration-300 ease-out group-hover:-translate-y-1",
          selected && "ring-2 ring-brand",
        )}
      >
        <span className="relative size-[52px] shrink-0 overflow-hidden rounded-[10px]" style={{ background: color }}>
          <Image src={image} alt="" fill sizes="104px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-sm leading-tight font-semibold text-ink">{marker.label}</span>
          {subtitle && <span className="text-[11px] leading-tight text-ink-muted">{subtitle}</span>}
          <span className="mt-0.5 flex items-center gap-0.5 text-[11px] leading-tight font-semibold [&_svg]:size-3 [&_svg]:transition-transform group-hover:[&_svg]:translate-x-0.5" style={{ color }}>
            {cta}
            <ChevronIcon />
          </span>
        </span>
      </span>
      {/* Leader: a dashed line flowing down to the point. */}
      <svg aria-hidden width="2" height="30" className={cx("overflow-visible drop-shadow-[0_1px_1px_rgb(0_0_0/0.5)]", edge)}>
        <line x1="1" y1="0" x2="1" y2="30" stroke="white" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 4" className="motion-safe:animate-leader-flow" />
      </svg>
      {/* The spot: a dot with two ripples spreading on the ground. */}
      <span aria-hidden className={cx("relative grid size-3 place-items-center", side === "right" && "ms-[26px]", side === "left" && "me-[26px]")}>
        <span className="absolute inset-0 rounded-full motion-safe:animate-pin-pulse" style={{ background: color, ...pulseAt(index) }} />
        <span className="absolute inset-0 rounded-full motion-safe:animate-pin-pulse" style={{ background: color, animationDelay: `${((index * 0.37) % 2.4) + 1.2}s` }} />
        <span className="relative size-3 rounded-full ring-2 ring-white" style={{ background: color }} />
      </span>
    </button>
  );
}
