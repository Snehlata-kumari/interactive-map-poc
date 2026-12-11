"use client";

import { useStage } from "@/components/map/map-stage";
import type { Point } from "@/lib/schema";
import { lonLatToPercent } from "./uae-geo";

/** Real coordinates (lon, lat). `minZoom` hides labels that would collide at the overview zoom. */
const CITIES: { name: string; at: [number, number]; capital?: boolean; minZoom?: number }[] = [
  { name: "Abu Dhabi", at: [54.3773, 24.4539], capital: true },
  { name: "Sharjah", at: [55.4033, 25.3463] },
  { name: "Ajman", at: [55.5136, 25.4052], minZoom: 1.7 },
  { name: "Umm Al Quwain", at: [55.5552, 25.5647], minZoom: 1.4 },
  { name: "Ras Al Khaimah", at: [55.9432, 25.7895] },
  { name: "Fujairah", at: [56.3265, 25.1288] },
  { name: "Al Ain", at: [55.7447, 24.2075] },
  { name: "Doha", at: [51.531, 25.2854] },
];
const COUNTRIES: { name: string; at: [number, number]; big?: boolean }[] = [
  { name: "United Arab Emirates", at: [54.15, 23.45], big: true },
  { name: "Saudi Arabia", at: [51.0, 23.9] },
  { name: "Oman", at: [56.95, 23.05] },
  { name: "Qatar", at: [51.2, 24.85] },
  { name: "Iran", at: [53.4, 27.0] },
];
const WATERS: { name: string; at: [number, number] }[] = [
  { name: "Arabian Gulf", at: [53.0, 25.95] },
  { name: "Gulf of Oman", at: [57.0, 24.75] },
  { name: "Strait of Hormuz", at: [56.55, 26.62] },
];

export const DUBAI: Point = lonLatToPercent(55.2708, 25.2048);
const SHADOW = "[text-shadow:0_1px_3px_rgb(0_0_0/75%),0_0_12px_rgb(0_0_0/35%)]";

/** Unscaled map labels: they follow the map while it pans and zooms but keep their size. */
export function UaeLabels({ onOpenDubai }: { onOpenDubai: () => void }) {
  const { toScreen, view } = useStage();
  const at = (lonLat: [number, number]) => toScreen(lonLatToPercent(...lonLat));
  const dubai = toScreen(DUBAI);

  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      {COUNTRIES.map((c) => {
        const p = at(c.at);
        return (
          <span key={c.name} style={{ left: p.x, top: p.y }} className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-semibold uppercase text-white ${SHADOW} ${c.big ? "text-sm tracking-[0.45em] text-white/90 sm:text-lg" : "text-[11px] tracking-[0.35em] text-white/70 sm:text-xs"}`}>
            {c.name}
          </span>
        );
      })}
      {WATERS.map((w) => {
        const p = at(w.at);
        return (
          <span key={w.name} style={{ left: p.x, top: p.y }} className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] font-medium italic tracking-[0.25em] text-[#bfe8f5]/85 sm:text-[13px] ${SHADOW}`}>
            {w.name}
          </span>
        );
      })}
      {CITIES.filter((c) => view.scale >= (c.minZoom ?? 0)).map((c) => {
        const p = at(c.at);
        return (
          <span key={c.name} style={{ left: p.x, top: p.y }} className="absolute flex -translate-y-1/2 items-center gap-1.5">
            <span className={`-ml-1 shrink-0 rounded-full border-2 border-white shadow ${c.capital ? "size-2.5 bg-[#f5c46b]" : "size-2 bg-white/80"}`} />
            <span className={`whitespace-nowrap text-xs font-semibold text-white sm:text-[13px] ${SHADOW}`}>{c.name}</span>
          </span>
        );
      })}

      {/* Dubai: the one interactive place, labelled as the hero of the map. */}
      <button
        type="button"
        onClick={onOpenDubai}
        style={{ left: dubai.x, top: dubai.y }}
        className="group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-offset-8"
        aria-label="Dubai. Open the Palm Jumeirah view"
      >
        <span className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#91eee4]/40 motion-reduce:animate-none" />
        <span className="relative block size-4 rounded-full border-[3px] border-white bg-[#0d6b6c] shadow-[0_0_0_4px_rgb(145_238_228/45%)]" />
        <span className="absolute bottom-full right-1/2 mb-2 flex translate-x-1 flex-col items-end">
          <span className="rounded-2xl border border-white/25 bg-[#071c27]/75 px-4 py-2.5 text-right shadow-[0_14px_34px_rgb(0_0_0/40%)] backdrop-blur-xl transition group-hover:-translate-y-1 group-hover:bg-[#0d6b6c]/90">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-[#91eee4]">Emirate of</span>
            <span className="block font-serif text-2xl font-semibold leading-tight tracking-wide text-white sm:text-3xl">Dubai</span>
            <span className="mt-1 block whitespace-nowrap text-xs font-medium text-white/85">Palm Jumeirah · Explore →</span>
          </span>
          <span className="mr-1 h-6 w-px bg-gradient-to-b from-white/80 to-white/0" />
        </span>
      </button>
    </div>
  );
}
