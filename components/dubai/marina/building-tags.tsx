"use client";

import { useStage } from "@/components/map/map-stage";
import { BUILDINGS, STATUS } from "./buildings";

/** A letter tag above each tower (unscaled); the hovered one shows the full name. */
export function BuildingTags({ hover }: { hover: string | null }) {
  const { toScreen } = useStage();
  return (
    <div className="pointer-events-none absolute inset-0 select-none" aria-hidden>
      {BUILDINGS.map((b) => {
        const top = b.outline.reduce((a, p) => (p[1] < a[1] ? p : a));
        const at = toScreen(top);
        const open = b.id === hover;
        // Towers at the top of the photo (A, C and F) cannot safely hold a tag
        // above their roofline. Flip the tag below its anchor when it approaches
        // the stage edge, including after a visitor pans or zooms the image.
        const below = at.y < 48;
        return (
          <span key={b.id} style={{ left: at.x, top: at.y }} className={`absolute flex -translate-x-1/2 flex-col items-center ${below ? "translate-y-1" : "-translate-y-full pb-1"}`}>
            <span
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 bg-[#071c27]/80 py-0.5 pl-1 pr-2 text-[11px] font-semibold text-white shadow-lg transition-transform data-[open=true]:scale-110"
              data-open={open}
            >
              <span className="grid size-4 place-items-center rounded-full text-[10px] font-bold text-[#071c27]" style={{ background: STATUS[b.status].color }}>
                {b.name.slice(-1)}
              </span>
              {open ? b.name : null}
            </span>
          </span>
        );
      })}
    </div>
  );
}
