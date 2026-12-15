"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MapStage, type StageApi } from "@/components/map/map-stage";
import { HotspotLayer } from "@/components/map/hotspot-layer";
import { CornerZoomControls } from "@/components/map/zoom-controls";
import { BackIcon } from "@/components/ui/icons";
import { LoadingOverlay } from "../loading-overlay";
import { STATUS, buildingById } from "../marina/buildings";
import { GLASS, ROUTES } from "../routes";
import { FloorCard } from "./floor-card";
import { FloorTag } from "./floor-tag";
import { SOLD_OUT, UNITS_PER_FLOOR, availableOn, parseFloor } from "./floors";
import { PHOTOS, SHOTS, floorBands, sideOf } from "./photos";
import { ViewSwitcher } from "./view-switcher";
import { PocMenu } from "../poc-menu";

const MAX_ZOOM = 4;

/**
 * One tower in real photographs, every visible floor a highlighted band. It opens framed on the
 * tower (zoom out for the whole skyline). Selecting a floor opens its apartments and its own URL
 * (/dubai/dubai-marina/<tower>/floor-<n>). Rendered by the tower's layout, so the photo and zoom
 * stay put while the floor URL changes.
 */
export function BuildingView() {
  const router = useRouter();
  const stage = useRef<StageApi | null>(null);
  const { building: id, floor: segments } = useParams<{ building: string; floor?: string[] }>();
  const building = buildingById(id)!;
  const shots = SHOTS[building.id];
  const floor = parseFloor(segments?.[0], building.floors);
  /** An apartment (plan, VR or photos) is open over the tower. */
  const deep = (segments?.length ?? 0) > 1;
  const [view, setView] = useState(0);
  const [loaded, setLoaded] = useState<number | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const status = STATUS[building.status];
  const shot = shots[view];
  const photo = PHOTOS[shot.photo];
  const bands = floorBands(shot, building.floors);

  const free = (n: number) => availableOn(building, n);
  const hotspots = [...bands].map(([n, points]) => ({
    id: String(n),
    label: `Floor ${n}, ${free(n) ? `${free(n)} apartments available` : "sold out"}`,
    points,
    color: free(n) ? status.color : SOLD_OUT,
  }));
  const go = (n: number) => router.push(ROUTES.floor(building.id, n), { scroll: false });
  const close = () => router.push(ROUTES.building(building.id), { scroll: false });
  const select = (n: string) => (Number(n) === floor ? close() : go(Number(n)));
  const tagged = Number(hover ?? floor ?? 0);

  /** Frame the tower, crown included, at about 80 % of the screen height. */
  const frame = () => {
    setLoaded(view);
    const api = stage.current;
    if (!api) return;
    const [tl, tr, br, bl] = shot.facade;
    const height = (bl[1] - tl[1]) * 1.25;
    const x = (tl[0] + tr[0] + br[0] + bl[0]) / 4;
    const scale = Math.min(MAX_ZOOM, Math.max(1, (0.8 * window.innerHeight) / ((api.box.h * height) / 100)));
    requestAnimationFrame(() => void api.zoomTo([x, bl[1] - height / 2], scale));
  };

  return (
    <main inert={deep} className="relative h-svh overflow-hidden bg-[#071c27] text-white">
      <MapStage
        key={view}
        image={photo.src}
        alt={`${building.name} ${photo.caption.toLowerCase()}, each visible floor highlighted`}
        size={photo.size}
        maxScale={MAX_ZOOM}
        apiRef={stage}
        onReady={frame}
        chrome={<>
          {bands.get(tagged) && <FloorTag outline={bands.get(tagged)!} floor={tagged} available={free(tagged)} total={UNITS_PER_FLOOR} />}
          <CornerZoomControls />
        </>}
      >
        {/* The tower itself, so it stands out from the skyline around it. */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          <polygon points={shot.facade.map((p) => p.join(",")).join(" ")} fill={status.color} fillOpacity={0.12} stroke={status.color} strokeWidth={2.5} vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 6px ${status.color})` }} />
        </svg>
        <HotspotLayer hotspots={hotspots} opacity={{ rest: 0.06, lit: 0.8, stroke: 0.35 }} activeId={hover} selectedId={floor ? String(floor) : null} onActivate={select} onHover={setHover} />
      </MapStage>

      <LoadingOverlay label={`Loading ${building.name}`} done={loaded === view} />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
        <Link href={ROUTES.marina} scroll={false} aria-label="Back to Dubai Marina" className={`pointer-events-auto flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}>
          <BackIcon /> Back to Dubai Marina
        </Link>
        <div className="pointer-events-auto flex items-start gap-2">
          <ViewSwitcher shots={shots} view={view} onView={setView} />
          <ul className={`hidden gap-4 px-4 py-2.5 text-xs font-medium md:flex ${GLASS}`} aria-label="Legend">
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: status.color }} />Apartments available</li>
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: SOLD_OUT }} />Sold out</li>
          </ul>
          <PocMenu />
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-48 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="pointer-events-none absolute bottom-0 left-0 z-30 p-5 pr-20 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: status.color }}>Dubai Marina · {status.label}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl">{building.name}</h1>
        <p className="mt-2 text-sm text-white/80">{building.floors} floors · {sideOf(shot) === "front" ? "Front" : "Back"}: {photo.caption.toLowerCase()} · Select a floor to see its apartments</p>
      </div>

      {floor && !deep && <FloorCard building={building} floor={floor} floors={building.floors} onClose={close} onStep={go} />}

      <p className="absolute bottom-2 right-16 z-30 rounded-md bg-black/45 px-2 py-0.5 text-[10px] text-white/80">
        Photo: <a href={photo.credit.url} target="_blank" rel="noreferrer" className="underline hover:text-white">{photo.credit.by}</a>, <a href={photo.credit.licenceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">{photo.credit.licence}</a>
      </p>
    </main>
  );
}
