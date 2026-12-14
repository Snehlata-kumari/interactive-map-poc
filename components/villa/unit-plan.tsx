"use client";

import Image from "next/image";
import { useState } from "react";
import type { VillaDetails } from "@/lib/schema";
import { cx } from "../ui";

const PILL = "cursor-pointer rounded-full px-4 py-2 text-[13px] font-medium transition-colors";

/** A unit's Floor Plan (the reference's plan page): Unit Layout (the unit's
 *  own plan) or On the Floor (the whole floor with the unit outlined), then
 *  back to the floor plan or into the VR tour. */
export function UnitPlanView({ details, onBack, onVr }: {
  details: VillaDetails;
  onBack: () => void;
  onVr?: () => void;
}) {
  const [floor, setFloor] = useState(false);
  const on = details.onFloor;
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col items-center gap-4 px-5 pt-5 sm:px-10">
      {on && (
        <div role="group" aria-label="Plan view" className="flex rounded-full bg-surface p-1 shadow-panel ring-1 ring-line">
          <button type="button" aria-pressed={!floor} onClick={() => setFloor(false)} className={cx(PILL, !floor ? "bg-ink text-white" : "text-ink hover:bg-surface-muted")}>Unit Layout</button>
          <button type="button" aria-pressed={floor} onClick={() => setFloor(true)} className={cx(PILL, floor ? "bg-ink text-white" : "text-ink hover:bg-surface-muted")}>On the Floor</button>
        </div>
      )}
      {floor && on ? (
        <figure className="relative w-full overflow-hidden rounded-3xl bg-surface ring-1 ring-line" style={{ aspectRatio: `${on.size[0]} / ${on.size[1]}` }}>
          <Image src={on.image} alt={`${details.title} on its floor`} fill sizes="(min-width: 1200px) 1100px, 100vw" className="object-contain" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
            <defs>
              <mask id="unit-mask">
                <rect width="100" height="100" fill="white" />
                <polygon points={on.outline.map((p) => p.join(",")).join(" ")} fill="black" />
              </mask>
            </defs>
            <rect width="100" height="100" fill="rgb(15 23 42 / 0.45)" mask="url(#unit-mask)" />
            <polygon points={on.outline.map((p) => p.join(",")).join(" ")} fill="none" stroke="#ef4444" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
        </figure>
      ) : (
        details.plan && (
          <figure className="relative min-h-[55vh] w-full max-w-4xl flex-1">
            <Image src={details.plan} alt={`${details.title} layout`} fill sizes="(min-width: 1200px) 1100px, 100vw" className="object-contain" />
          </figure>
        )
      )}
      <p className="text-xs text-ink-muted">
        {floor ? "The unit on its floor plan." : "Typical layout for this type; the unit itself may be mirrored or differ slightly."}
      </p>
      <div className="flex flex-wrap justify-center gap-3 pb-4">
        <button type="button" onClick={onBack} className={cx(PILL, "bg-ink px-5 py-2.5 text-white hover:brightness-125")}>Return to Floor Plan</button>
        {onVr && <button type="button" onClick={onVr} className={cx(PILL, "border border-line bg-surface px-5 py-2.5 hover:bg-surface-muted")}>Enter VR</button>}
      </div>
    </div>
  );
}
