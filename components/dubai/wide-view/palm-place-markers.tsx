"use client";

import {
  BeachIcon,
  CafeIcon,
  HotelIcon,
  MallIcon,
  WorkspaceIcon,
} from "@/components/ui/icons";
import type { ComponentType } from "react";
import { useStage } from "@/components/map/map-stage";
import { PALM_PLACES, type PalmPlace, type PalmPlaceKind } from "./places";

const CATEGORIES: Record<PalmPlaceKind, { label: string; colour: string; Icon: ComponentType }> = {
  cafe: { label: "Café", colour: "text-[#a75129]", Icon: CafeIcon },
  mall: { label: "Mall", colour: "text-[#6e4fa3]", Icon: MallIcon },
  beach: { label: "Beach", colour: "text-[#087caa]", Icon: BeachIcon },
  hotel: { label: "Hotel", colour: "text-[#a04b1b]", Icon: HotelIcon },
  workspace: { label: "Workspace", colour: "text-[#08715f]", Icon: WorkspaceIcon },
};

function PlaceMarker({ place }: { place: PalmPlace }) {
  const { toScreen } = useStage();
  const point = toScreen(place.at);
  const category = CATEGORIES[place.kind];
  const Icon = category.Icon;
  const popupId = `palm-place-${place.id}`;
  const popupBelow = place.popup === "below";

  return (
    <button
      type="button"
      data-no-pan
      style={{ left: point.x, top: point.y }}
      className="group pointer-events-auto absolute z-10 -translate-x-1/2 -translate-y-1/2 hover:z-20 focus-visible:z-20 focus-visible:outline-offset-4"
      aria-label={`${category.label}: ${place.name}`}
      aria-describedby={popupId}
    >
      <span className="relative flex size-8 items-center justify-center rounded-full border-2 border-white bg-white shadow-[0_3px_10px_rgb(0_0_0/42%)] transition duration-150 group-hover:scale-110 group-focus-visible:scale-110 sm:size-9">
        <span className={`scale-75 ${category.colour}`}><Icon /></span>
        <span className="absolute -bottom-0.5 size-2.5 rotate-45 border-b-2 border-r-2 border-white bg-white" />
      </span>

      <span
        id={popupId}
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-20 w-max max-w-52 -translate-x-1/2 rounded-xl border border-white/75 bg-white px-3 py-2 text-left shadow-[0_10px_28px_rgb(0_0_0/28%)] opacity-0 transition duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 ${popupBelow ? "top-full mt-3 translate-y-1 group-hover:translate-y-0 group-focus-visible:translate-y-0" : "bottom-full mb-3 -translate-y-1 group-hover:translate-y-0 group-focus-visible:translate-y-0"}`}
      >
        <span className={`block text-[10px] font-bold uppercase tracking-[0.16em] ${category.colour}`}>{category.label}</span>
        <span className="mt-0.5 block text-sm font-semibold leading-5 text-[#17212c]">{place.name}</span>
      </span>
    </button>
  );
}

/** Unscaled Google Maps-inspired category pins, with names exposed on hover and keyboard focus. */
export function PalmPlaceMarkers() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 select-none">
        {PALM_PLACES.map((place) => <PlaceMarker key={place.id} place={place} />)}
      </div>

      <aside aria-label="Map place icons" className="pointer-events-auto absolute right-4 top-20 hidden rounded-xl border border-white/35 bg-[#071c27]/80 p-2.5 shadow-lg backdrop-blur-md lg:block">
        <p className="px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-white/65">Explore Palm</p>
        <div className="grid grid-cols-2 gap-1">
          {(Object.keys(CATEGORIES) as PalmPlaceKind[]).map((kind) => {
            const { Icon, label, colour } = CATEGORIES[kind];
            return <span key={kind} className="flex items-center gap-1.5 rounded-md px-1 py-1 text-[11px] font-medium text-white/90"><span className={`flex size-5 items-center justify-center rounded-full bg-white ${colour}`}><Icon /></span>{label}</span>;
          })}
        </div>
      </aside>
    </>
  );
}
