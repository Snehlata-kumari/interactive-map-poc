"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { BackIcon, ChevronIcon, CloseIcon } from "@/components/ui/icons";
import { STATUS, type Building } from "../marina/buildings";
import { ROUTES } from "../routes";
import { floorUnits } from "./floors";

const aed = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const STEP = "grid size-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30 focus-visible:outline-white";

/**
 * The units on one floor, each opening its floor plan. Non-modal dialog: focus on open, Esc closes, ↑/↓ (or the arrows)
 * step to the floor above or below.
 */
export function FloorCard({ building, floor, floors, onClose, onStep }: {
  building: Building;
  floor: number;
  floors: number;
  onClose: () => void;
  onStep: (floor: number) => void;
}) {
  const card = useRef<HTMLElement>(null);
  const units = floorUnits(building, floor);
  const free = units.filter((u) => u.available).length;
  const status = STATUS[building.status];

  useEffect(() => card.current?.focus(), [floor]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowUp" && floor < floors) onStep(floor + 1);
    else if (e.key === "ArrowDown" && floor > 1) onStep(floor - 1);
    else return;
    e.preventDefault();
  };

  return (
    <section
      ref={card}
      role="dialog"
      aria-labelledby="floor-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="absolute inset-x-3 bottom-3 z-40 max-h-[62svh] overflow-y-auto rounded-2xl border border-white/20 bg-[#071c27]/92 p-5 text-white shadow-2xl shadow-black/40 outline-none sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-32 sm:w-96"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: status.color }}>{building.name}</p>
          <h2 id="floor-title" className="mt-1 text-2xl font-semibold tracking-tight">Floor {floor}</h2>
          <p className="mt-0.5 text-sm text-white/70">{free ? `${free} of ${units.length} apartments available` : "Sold out"}</p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => onStep(floor + 1)} disabled={floor >= floors} aria-label="Floor above" className={STEP}>
            <span className="-rotate-90"><ChevronIcon /></span>
          </button>
          <button type="button" onClick={() => onStep(floor - 1)} disabled={floor <= 1} aria-label="Floor below" className={STEP}>
            <span className="rotate-90"><ChevronIcon /></span>
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className={STEP}><CloseIcon /></button>
        </div>
      </div>

      <Link
        href={ROUTES.building(building.id)}
        scroll={false}
        className="mt-4 flex w-fit items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/20 focus-visible:outline-white"
      >
        <BackIcon /> View building image
      </Link>

      <ul className="mt-4 space-y-2">
        {units.map((u) => (
          <li key={u.number}>
            <Link
              href={ROUTES.apartment(building.id, u.number)}
              scroll={false}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition hover:border-white/50 hover:bg-white/10 focus-visible:outline-white ${u.available ? "border-white/15 bg-white/5" : "border-white/5 text-white/50"}`}
            >
              <div>
                <p className="text-sm font-semibold">Apartment {u.number} · {u.type}</p>
                <p className="text-xs text-white/60">{u.sqft.toLocaleString("en")} sq ft · {u.facing} view · Floor plan, VR &amp; photos</p>
              </div>
              <p className="flex items-center gap-2 text-right text-sm font-semibold tabular-nums">
                {u.available ? <>AED {aed.format(u.priceAed)}</> : "Sold"}
                <ChevronIcon />
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-lg bg-[#f5c46b]/15 px-3 py-2 text-xs text-[#f8dca6]">Sample data: apartments and prices are placeholders.</p>
    </section>
  );
}
