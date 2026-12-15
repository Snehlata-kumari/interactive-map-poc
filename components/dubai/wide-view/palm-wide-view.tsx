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
import { MARINA_AREA, MARINA_CENTRE, WIDE_CREDIT_URL, WIDE_IMAGE, WIDE_SIZE } from "./places";
import { WideLabels } from "./wide-labels";
import { PocMenu } from "../poc-menu";

/** The ISS photo is 4287 px wide: past 3× a screen-wide fit it only gets softer. */
const MAX_ZOOM = 3;
const MARINA = [{ id: "dubai-marina", label: "Dubai Marina: open the buildings view", points: MARINA_AREA, color: "#91eee4" }];

/**
 * Wide view: Palm Jumeirah and the coast around it, from the space station. Dubai Marina is
 * highlighted; clicking it zooms in, then opens the Dubai Marina buildings scene.
 */
export function PalmWideView() {
  const router = useRouter();
  const stage = useRef<StageApi | null>(null);
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<string | null>(null);

  const openMarina = async () => {
    router.prefetch(ROUTES.marina);
    await stage.current?.zoomTo(MARINA_CENTRE, MAX_ZOOM);
    router.push(ROUTES.marina);
  };

  return (
    <main className="relative h-svh overflow-hidden bg-[#071c27] text-white">
      <MapStage
        image={WIDE_IMAGE}
        alt="Palm Jumeirah and the Dubai coast from the International Space Station, with Dubai Marina highlighted"
        size={WIDE_SIZE}
        maxScale={MAX_ZOOM}
        apiRef={stage}
        onReady={() => {
          setReady(true);
          // Phones see a slice, and the title covers the bottom: bring the Marina up to the middle.
          if (window.innerWidth < 768) void stage.current?.zoomTo([32, 68], 1.6);
        }}
        chrome={<><WideLabels onOpenMarina={openMarina} /><CornerZoomControls /></>}
      >
        <HotspotLayer
          hotspots={MARINA}
          opacity={{ rest: 0.22, lit: 0.4 }}
          activeId={hover}
          onActivate={openMarina}
          onHover={setHover}
        />
      </MapStage>

      <LoadingOverlay label="Loading the wide view" done={ready} />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4 sm:p-6">
        <Link href={ROUTES.palm} className={`pointer-events-auto flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}>
          <BackIcon /> Palm Jumeirah
        </Link>
        <PocMenu />
      </header>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-48 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="pointer-events-none absolute bottom-0 left-0 z-30 p-5 pr-20 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b6d9e7]">Dubai · Wide view from the space station</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl">Palm Jumeirah &amp; around</h1>
        <p className="mt-2 text-sm text-white/80">Select the highlighted <strong className="font-semibold text-[#91eee4]">Dubai Marina</strong> to see its buildings</p>
      </div>

      <p className="absolute bottom-2 right-16 z-30 rounded-md bg-black/45 px-2 py-0.5 text-[10px] text-white/80">
        Photo: <a href={WIDE_CREDIT_URL} target="_blank" rel="noreferrer" className="underline hover:text-white">NASA JSC, ISS065-E-746</a>, public domain
      </p>
    </main>
  );
}
