"use client";

import { useStage } from "@/components/map/map-stage";
import type { Point } from "@/lib/schema";

/** An unscaled label beside a floor band (to the right of its rightmost corner). */
export function FloorTag({ outline, floor, available, total }: { outline: Point[]; floor: number; available: number; total: number }) {
  const { toScreen } = useStage();
  const right = outline.reduce((a, p) => (p[0] > a[0] ? p : a));
  const midY = outline.reduce((s, p) => s + p[1], 0) / outline.length;
  const at = toScreen([right[0], midY]);
  return (
    <div style={{ left: at.x + 10, top: at.y }} className="pointer-events-none absolute -translate-y-1/2 select-none" aria-hidden>
      <span className="flex items-center gap-2 whitespace-nowrap rounded-full border border-white/40 bg-[#071c27]/85 py-1 pl-3 pr-3 text-xs font-semibold text-white shadow-lg">
        Floor {floor}
        <span className="font-normal text-white/70">{available ? `${available}/${total} available` : "Sold out"}</span>
      </span>
    </div>
  );
}
