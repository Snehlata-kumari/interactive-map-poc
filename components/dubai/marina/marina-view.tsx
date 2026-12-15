"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MapStage, type StageApi } from "@/components/map/map-stage";
import { HotspotLayer } from "@/components/map/hotspot-layer";
import { CornerZoomControls } from "@/components/map/zoom-controls";
import { BackIcon } from "@/components/ui/icons";
import { LoadingOverlay } from "../loading-overlay";
import { GLASS, ROUTES } from "../routes";
import { BuildingTags } from "./building-tags";
import { BUILDINGS, MARINA_CREDIT_URL, MARINA_IMAGE, MARINA_SIZE, STATUS, buildingById } from "./buildings";
import { PocMenu } from "../poc-menu";

const MAX_ZOOM = 2.5;
const HOTSPOTS = BUILDINGS.map((b) => ({ id: b.id, label: `${b.name}, ${STATUS[b.status].label}`, points: b.outline, color: STATUS[b.status].color }));

/** Middle of a tower's outline (image percent), where the camera zooms before going inside. */
const centre = (id: string) => {
  const pts = buildingById(id)!.outline;
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] as [number, number];
};

/**
 * Dubai Marina: the towers seen from The View, each one highlighted. Selecting a tower zooms into
 * it and opens the building view (/dubai/dubai-marina/<id>).
 */
export function MarinaView() {
  const router = useRouter();
  const stage = useRef<StageApi | null>(null);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  const open = async (id: string) => {
    if (opening) return;
    setOpening(id);
    router.prefetch(ROUTES.building(id));
    await stage.current?.zoomTo(centre(id), MAX_ZOOM);
    router.push(ROUTES.building(id));
  };

  return (
    <main className="relative h-svh overflow-hidden bg-[#071c27] text-white">
      <MapStage
        image={MARINA_IMAGE}
        alt="Dubai Marina towers above a harbour full of yachts, each tower highlighted"
        size={MARINA_SIZE}
        maxScale={MAX_ZOOM}
        apiRef={stage}
        onReady={() => {
          setReady(true);
          // `cover` trims a little of this 3:2 photo on wide screens. Pin its top
          // edge initially so the tallest towers and their labels are all present.
          requestAnimationFrame(() => void stage.current?.zoomTo([50, 0], 1));
        }}
        chrome={<><BuildingTags hover={opening ?? hover} /><CornerZoomControls /></>}
      >
        <HotspotLayer hotspots={HOTSPOTS} opacity={{ rest: 0.12, lit: 0.32 }} activeId={hover} selectedId={opening} onActivate={open} onHover={setHover} />
      </MapStage>

      <LoadingOverlay label="Loading Dubai Marina" done={ready} />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4 sm:p-6">
        <Link href={ROUTES.palm} className={`pointer-events-auto flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}>
          <BackIcon /> Palm Jumeirah
        </Link>
        <div className="pointer-events-auto flex items-center gap-2">
          <ul className={`hidden gap-4 px-4 py-2.5 text-xs font-medium sm:flex ${GLASS}`} aria-label="Legend">
            {Object.values(STATUS).map((s) => (
              <li key={s.label} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</li>
            ))}
          </ul>
          <PocMenu />
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-48 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="pointer-events-none absolute bottom-0 left-0 z-30 p-5 pr-20 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b6d9e7]">Dubai · From The View, 240 m</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl">Dubai Marina</h1>
        <p className="mt-2 text-sm text-white/80">Select a building to step inside</p>
      </div>

      <p className="absolute bottom-2 right-16 z-30 rounded-md bg-black/45 px-2 py-0.5 text-[10px] text-white/80">
        Photo: <a href={MARINA_CREDIT_URL} target="_blank" rel="noreferrer" className="underline hover:text-white">dconvertini</a>, <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer" className="underline hover:text-white">CC BY-SA 2.0</a>
      </p>
    </main>
  );
}
