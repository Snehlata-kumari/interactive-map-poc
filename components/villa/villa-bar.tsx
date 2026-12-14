"use client";

import type { VillaDetails } from "@/lib/schema";
import { PANEL, cx } from "../ui";
import { NextIcon } from "../ui/icons";

/** scene.details: the villa's name and a "View details" button, bottom centre
 *  (Al Metlaa's villa page). */
export function VillaBar({ details, onOpen }: { details: VillaDetails; onOpen: () => void }) {
  const label = [details.title, details.subtitle?.[0]].filter(Boolean).join(" · ");
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-6 z-20 flex justify-center">
      <div className={cx(PANEL, "pointer-events-auto flex max-w-full items-center gap-3 rounded-full py-2 ps-5 pe-2")}>
        <span className="truncate text-sm font-semibold tracking-tight">{label}</span>
        <button
          type="button"
          onClick={onOpen}
          className="group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white hover:brightness-125"
        >
          View details
          <span className="transition-transform group-hover:translate-x-0.5"><NextIcon /></span>
        </button>
      </div>
    </div>
  );
}
