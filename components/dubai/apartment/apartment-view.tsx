"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { BackIcon } from "@/components/ui/icons";
import { STATUS, buildingById } from "../marina/buildings";
import { floorUnits } from "../building/floors";
import { ROUTES } from "../routes";
import { FloorPlan } from "./floor-plan";
import { planFor } from "./plans";
import { PlotGallery } from "./plot-gallery";
import type { Mode } from "./route";
import { VrTour } from "./vr-tour";

const aed = new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 });
const CTA =
  "flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition focus-visible:outline-white";

/**
 * One apartment over the tower view: its floor plan and details, with a home tour and
 * "Explore plot" (room-by-room photos). Non-modal dialog: focus on open, Esc goes back to the floor.
 */
export function ApartmentView({
  buildingId,
  floor,
  unitNumber,
  mode,
  room,
}: {
  buildingId: string;
  floor: number;
  unitNumber: number;
  mode: Mode;
  room?: string;
}) {
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const building = buildingById(buildingId)!;
  const unit = floorUnits(building, floor).find(
    (u) => u.number === unitNumber,
  )!;
  const plan = planFor(unit.type);
  const status = STATUS[building.status];
  const here = ROUTES.apartment(building.id, unit.number);
  const title = `Apartment ${unit.number} · ${unit.type}`;

  useEffect(() => {
    if (mode === "plan") panel.current?.focus();
  }, [mode]);

  const back = () =>
    router.push(ROUTES.floor(building.id, floor), { scroll: false });
  const toPlan = () => router.push(here, { scroll: false });
  const openRoom = (e: React.SyntheticEvent<SVGGElement>) =>
    router.push(
      ROUTES.plot(building.id, unit.number, e.currentTarget.dataset.id),
      { scroll: false },
    );
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    back();
  };

  if (mode === "vr")
    return (
      <VrTour
        plan={plan}
        title={title}
        buildingId={building.id}
        onClose={toPlan}
      />
    );
  if (mode === "plot")
    return (
      <PlotGallery plan={plan} title={title} room={room} onClose={toPlan} />
    );

  return (
    <section
      ref={panel}
      role="dialog"
      aria-labelledby="apartment-title"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#071c27]/80 p-3 text-white outline-none backdrop-blur-md sm:p-6"
    >
      <div className="mx-auto flex min-h-full max-w-6xl flex-col gap-4 lg:flex-row lg:items-stretch">
        <div className="flex min-h-[55svh] flex-1 flex-col rounded-2xl bg-[#fbfaf7] p-4 text-[#23313a] shadow-2xl sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5d6b73]">
            Floor plan · Select a room to see it
          </p>
          <div className="min-h-0 flex-1 pt-2">
            <FloorPlan
              plan={plan}
              title={`${title} floor plan`}
              onRoom={openRoom}
            />
          </div>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-[#071c27]/90 p-5 lg:w-96">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={back}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-white"
            >
              <BackIcon /> Floor {floor}
            </button>
            <Link
              href={ROUTES.building(building.id)}
              scroll={false}
              className="rounded-lg px-2 py-1.5 text-sm text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-white"
            >
              View building image
            </Link>
          </div>
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: status.color }}
            >
              {building.name} · Floor {floor}
            </p>
            <h2
              id="apartment-title"
              className="mt-1 text-3xl font-semibold tracking-tight"
            >
              Apartment {unit.number}
            </h2>
            <p className="mt-1 text-white/70">
              {unit.type} · {unit.sqft.toLocaleString("en")} sq ft ·{" "}
              {unit.facing} view
            </p>
            <p className="mt-3 text-2xl font-semibold tabular-nums">
              {unit.available ? `AED ${aed.format(unit.priceAed)}` : "Sold"}
            </p>
          </div>

          <ul className="grid grid-cols-2 gap-2 text-sm">
            {plan.rooms
              .filter((r) => r.kind !== "hall")
              .map((r) => (
                <li key={r.id} className="rounded-lg bg-white/5 px-3 py-2">
                  <span className="block font-medium">{r.name}</span>
                  <span className="text-xs text-white/60">
                    {r.rect[2].toFixed(1)} × {r.rect[3].toFixed(1)} m
                  </span>
                </li>
              ))}
          </ul>

          <div className="mt-auto flex gap-2">
            <Link
              href={ROUTES.vr(building.id, unit.number)}
              scroll={false}
              className={`${CTA} bg-[#91eee4] text-[#071c27] hover:bg-white`}
            >
              Home Tour
            </Link>
            <Link
              href={ROUTES.plot(building.id, unit.number)}
              scroll={false}
              className={`${CTA} border border-white/25 hover:bg-white/10`}
            >
              Room Gallery
            </Link>
          </div>
          <p className="rounded-lg bg-[#f5c46b]/15 px-3 py-2 text-xs text-[#f8dca6]">
            Sample data: plan, price and interior photos are placeholders, not
            this apartment.
          </p>
        </aside>
      </div>
    </section>
  );
}
