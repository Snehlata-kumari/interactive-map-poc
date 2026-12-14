"use client";

import Image from "next/image";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Media } from "@/lib/schema";
import { Pano } from "../media/pano";
import { cx } from "../ui";
import { TourIcon } from "../ui/icons";
import { EYEBROW } from "./villa-overview";

const room = (m: Media) => m.label?.split(" · ").at(-1) ?? m.label ?? "Room";

/** Explore VR in the page (the reference's VR view): the 360° room in a
 *  framed box, its doorways walk to the next room, the rooms as tabs along
 *  the bottom, the unit's plan in the corner; Open full screen enlarges it. */
export function UnitVrView({ tour, plan, eyebrow }: { tour: Media[]; plan?: string; eyebrow?: string }) {
  const [i, setI] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const doors = useMemo(() => (tour[i]?.links ?? []).flatMap((l) => {
    const k = tour.findIndex((m) => m.label === l.to);
    return k < 0 ? [] : [{ k, label: room(tour[k]), yaw: l.yaw, pitch: l.pitch ?? -20 }];
  }), [tour, i]);
  const walk = useCallback((n: number) => setI(doors[n].k), [doors]);
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen());
  const item = tour[i];
  if (!item) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow && <p className={EYEBROW}>{eyebrow}</p>}
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">Explore VR</h2>
          <p className="mt-1 text-sm text-ink-muted">Walk through a typical home of this type</p>
        </div>
        <button type="button" onClick={full} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[13px] font-medium hover:bg-surface-muted">
          <TourIcon /> Open full screen
        </button>
      </div>
      <div ref={box} className="relative mt-6 h-[64vh] min-h-[380px] overflow-hidden rounded-3xl bg-black">
        <Pano key={i} src={item.src} label={room(item)} yaw={item.yaw} links={doors} onLink={walk} />
        {plan && (
          <div className="pointer-events-none absolute end-4 bottom-20 hidden h-28 w-40 overflow-hidden rounded-xl bg-white/90 ring-1 ring-white/30 sm:block">
            <Image src={plan} alt="" fill sizes="160px" className="object-contain p-1" />
          </div>
        )}
        <nav aria-label="Rooms" className="absolute inset-x-4 bottom-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {tour.map((m, k) => (
            <button
              key={m.label ?? k} type="button" data-k={k} aria-current={k === i} onClick={(e) => setI(Number(e.currentTarget.dataset.k))}
              className={cx("h-10 shrink-0 cursor-pointer rounded-lg border px-5 text-[13px] font-medium tracking-wide uppercase transition-colors",
                k === i ? "border-white/70 bg-white/80 text-ink" : "border-white/15 bg-black/55 text-white/80 backdrop-blur hover:bg-black/75")}
            >
              {room(m)}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
