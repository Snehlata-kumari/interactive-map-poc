"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { MapStage, useStage, type StageApi } from "@/components/map/map-stage";
import { CornerZoomControls } from "@/components/map/zoom-controls";
import { COUNTRY_BORDERS, EMIRATE_BORDERS, UAE_OUTLINE } from "./uae-geo";
import { DUBAI, UaeLabels } from "./uae-labels";
import { ROUTES } from "./routes";
import { PocMenu } from "./poc-menu";

/** NASA MODIS (Aqua) true colour, 10 Nov 2024, 250 m/px, plate carrée over UAE_EXTENT. */
const MAP = "/uae/uae-satellite.jpg";
const MAP_SIZE: [number, number] = [3072, 2398];
/** Past ~2.5× a screen-wide fit the 250 m satellite pixels would only get softer. */
const MAX_ZOOM = 2.5;

const GLASS = "rounded-2xl border border-white/20 bg-[#071c27]/70 text-white shadow-lg shadow-black/20 backdrop-blur-xl";

/** Borders drawn in image percent. The stage zooms with a CSS transform, which non-scaling-stroke
 *  ignores, so stroke widths are divided by the zoom to stay the same on screen. */
function Borders() {
  const k = 1 / useStage().view.scale;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      {/* Spotlight: everything but UAE land is dimmed a little. */}
      <path d={`M0 0H100V100H0Z${UAE_OUTLINE}`} fillRule="evenodd" fill="#03121a" fillOpacity={0.3} />
      <path d={UAE_OUTLINE} fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={k} vectorEffect="non-scaling-stroke" />
      <path d={EMIRATE_BORDERS} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={k} strokeDasharray={`${3 * k} ${4 * k}`} vectorEffect="non-scaling-stroke" />
      <path d={COUNTRY_BORDERS} fill="none" stroke="#071c27" strokeOpacity={0.5} strokeWidth={4 * k} vectorEffect="non-scaling-stroke" />
      <path d={COUNTRY_BORDERS} fill="none" stroke="#ffffff" strokeOpacity={0.95} strokeWidth={1.6 * k} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Satellite map of the UAE and its neighbours. Dubai zooms in, then opens Palm Jumeirah. */
export function UaeMap() {
  const router = useRouter();
  const stage = useRef<StageApi | null>(null);
  const openDubai = async () => {
    router.prefetch(ROUTES.palm);
    await stage.current?.zoomTo(DUBAI, MAX_ZOOM);
    router.push(ROUTES.palm);
  };
  // Old links used /dubai#palm-jumeirah.
  useEffect(() => {
    if (window.location.hash === "#palm-jumeirah") router.replace(ROUTES.palm);
  }, [router]);

  return (
    <main className="relative h-svh overflow-hidden bg-[#071c27] text-white">
      <MapStage
        image={MAP}
        alt="Satellite map of the United Arab Emirates and the surrounding Gulf region"
        size={MAP_SIZE}
        maxScale={MAX_ZOOM}
        apiRef={stage}
        // Phones see a slice of the map: glide to Dubai so the hero label is in view.
        onReady={() => { if (window.innerWidth < 768) void stage.current?.zoomTo(DUBAI, 1); }}
        chrome={<><UaeLabels onOpenDubai={openDubai} /><CornerZoomControls /></>}
      >
        <Borders />
      </MapStage>

      <header className={`pointer-events-none absolute left-4 top-4 z-20 px-5 py-3.5 sm:left-6 sm:top-6 ${GLASS}`}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#91eee4]">United Arab Emirates</p>
        <h1 className="mt-0.5 text-xl font-semibold tracking-tight sm:text-2xl">Dubai Explorer</h1>
      </header>
      <div className="absolute right-4 top-4 z-30 sm:right-6 sm:top-6">
        <PocMenu />
      </div>

      <aside className={`absolute bottom-4 left-4 z-20 hidden w-80 p-5 sm:block sm:bottom-6 sm:left-6 ${GLASS}`}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#91eee4]">Dubai</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Palm Jumeirah</h2>
        <p className="mt-2 text-sm leading-6 text-white/80">Fly in from the Gulf and look down the Palm to Atlantis, with the island alive below you.</p>
        <button type="button" onClick={openDubai} className="mt-4 flex w-full items-center justify-between rounded-xl bg-[#0d6b6c] px-4 py-3 text-sm font-semibold transition hover:bg-[#0f7f80] focus-visible:outline-white">
          Open Palm Jumeirah <span aria-hidden="true">→</span>
        </button>
      </aside>

      <p className="pointer-events-none absolute bottom-2 right-16 z-20 hidden rounded-md bg-black/45 px-2 py-0.5 text-[10px] text-white/75 sm:block">
        Imagery: NASA GIBS / MODIS Aqua, 10 Nov 2024 · Borders: Natural Earth
      </p>
    </main>
  );
}
