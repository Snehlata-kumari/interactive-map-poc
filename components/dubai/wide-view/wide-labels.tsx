"use client";

import { useStage } from "@/components/map/map-stage";
import { MARINA_PIN, PLACES } from "./places";

const SHADOW = "[text-shadow:0_1px_3px_rgb(0_0_0/75%),0_0_12px_rgb(0_0_0/35%)]";

/** Unscaled labels over the wide view; the Dubai Marina pin is the one way in. */
export function WideLabels({ onOpenMarina }: { onOpenMarina: () => void }) {
  const { toScreen } = useStage();
  const pin = toScreen(MARINA_PIN);

  return (
    <div className="pointer-events-none absolute inset-0 select-none">
      {PLACES.map((p) => {
        const at = toScreen(p.at);
        return p.kind === "water" ? (
          <span key={p.name} style={{ left: at.x, top: at.y }} className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-medium italic tracking-[0.3em] text-[#bfe8f5]/85 sm:text-sm ${SHADOW}`}>
            {p.name}
          </span>
        ) : (
          <span key={p.name} style={{ left: at.x, top: at.y }} className="absolute flex -translate-y-1/2 items-center gap-1.5">
            <span className="-ml-1 size-2 shrink-0 rounded-full border-2 border-white bg-white/80 shadow" />
            <span className={`whitespace-nowrap text-xs font-semibold text-white sm:text-[13px] ${SHADOW}`}>{p.name}</span>
          </span>
        );
      })}

      <button
        type="button"
        onClick={onOpenMarina}
        style={{ left: pin.x, top: pin.y }}
        className="group pointer-events-auto absolute -translate-x-1/2 focus-visible:outline-offset-8"
        aria-label="Dubai Marina. Open the buildings view"
      >
        <span className="absolute left-1/2 top-0 size-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-[#91eee4]/45 motion-reduce:animate-none" />
        <span className="relative block size-3.5 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0d6b6c] shadow-[0_0_0_4px_rgb(145_238_228/45%)]" />
        <span className="absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 flex-col items-center">
          <span className="rounded-2xl border border-white/25 bg-[#071c27]/80 px-4 py-2.5 text-center shadow-[0_14px_34px_rgb(0_0_0/40%)] backdrop-blur-xl transition group-hover:-translate-y-1 group-hover:bg-[#0d6b6c]/90">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.3em] text-[#91eee4]">Explore</span>
            <span className="block font-serif text-xl font-semibold leading-tight text-white sm:text-2xl">Dubai Marina</span>
            <span className="mt-1 block whitespace-nowrap text-xs font-medium text-white/85">Buildings &amp; apartments →</span>
          </span>
          <span className="h-5 w-px bg-gradient-to-b from-white/80 to-white/0" />
        </span>
      </button>
    </div>
  );
}
