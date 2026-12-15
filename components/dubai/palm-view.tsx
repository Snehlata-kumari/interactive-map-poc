"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HotspotLayer } from "@/components/map/hotspot-layer";
import { MapStage, type StageApi } from "@/components/map/map-stage";
import { CornerZoomControls } from "@/components/map/zoom-controls";
import { BackIcon, DroneIcon } from "@/components/ui/icons";
import { DroneTour } from "./drone-tour/drone-tour";
import { LoadingOverlay } from "./loading-overlay";
import { GLASS, ROUTES } from "./routes";
import {
  MARINA_AREA,
  MARINA_CENTRE,
  WIDE_CREDIT_URL,
  WIDE_IMAGE,
  WIDE_SIZE,
} from "./wide-view/places";
import { PalmPlaceMarkers } from "./wide-view/palm-place-markers";
import { WideLabels } from "./wide-view/wide-labels";
import { PocMenu } from "./poc-menu";

/** A satellite frame that includes both Palm Jumeirah and the real Dubai Marina location. */
const MARINA = [
  {
    id: "dubai-marina",
    label: "Dubai Marina: explore buildings and flats",
    points: MARINA_AREA,
    color: "#91eee4",
  },
];
const MAX_ZOOM = 3;
/** Keep the loader up at least this long so the switch from the map reads as a transition. */
const MIN_LOADER_MS = 450;

const DRONE =
  "flex items-center gap-2 rounded-xl bg-[#91eee4] font-semibold text-[#071c27] shadow-lg shadow-black/20 transition hover:bg-white focus-visible:outline-white";

/**
 * Palm Jumeirah: a zoomable satellite view that places Dubai Marina in its real position.
 * The highlighted Marina area is the map entry to buildings and flats; Drone view opens separately.
 */
export function PalmView() {
  const router = useRouter();
  const stage = useRef<StageApi | null>(null);
  const [ready, setReady] = useState(false);
  const [touring, setTouring] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const droneButton = useRef<HTMLButtonElement>(null);
  const closeTour = () => {
    setTouring(false);
    requestAnimationFrame(() => droneButton.current?.focus());
  };
  const openMarina = async () => {
    router.prefetch(ROUTES.marina);
    await stage.current?.zoomTo(MARINA_CENTRE, MAX_ZOOM);
    router.push(ROUTES.marina);
  };

  if (touring) return <DroneTour onClose={closeTour} />;

  return (
    <main className="relative h-svh overflow-hidden bg-[#071c27] text-white">
      <MapStage
        image={WIDE_IMAGE}
        alt="Palm Jumeirah and Dubai Marina from above, with Dubai Marina highlighted"
        size={WIDE_SIZE}
        maxScale={MAX_ZOOM}
        apiRef={stage}
        onReady={() => {
          setTimeout(() => setReady(true), MIN_LOADER_MS);
          // A phone's portrait viewport would otherwise crop the Marina off the left edge.
          if (window.innerWidth < 768)
            void stage.current?.zoomTo(MARINA_CENTRE, 1.2);
        }}
        chrome={
          <>
            <WideLabels onOpenMarina={openMarina} />
            <PalmPlaceMarkers />
            <CornerZoomControls />
          </>
        }
      >
        <HotspotLayer
          hotspots={MARINA}
          opacity={{ rest: 0.22, lit: 0.42 }}
          activeId={hover}
          onActivate={openMarina}
          onHover={setHover}
        />
      </MapStage>

      <LoadingOverlay label="Loading Palm Jumeirah" done={ready} />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4 sm:p-6">
        <Link
          href={ROUTES.uae}
          className={`pointer-events-auto flex items-center gap-1 px-6 py-2.5 text-sm font-medium ${GLASS}`}
        >
          <BackIcon /> UAE map
        </Link>
        <div className="flex items-start gap-2">
          <button
            ref={droneButton}
            type="button"
            onClick={() => setTouring(true)}
            className={`pointer-events-auto px-4 py-2.5 text-sm ${DRONE}`}
          >
            <DroneIcon /> Drone view
          </button>
          <PocMenu />
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-56 bg-gradient-to-t from-black/60 to-transparent" />
      <div className="pointer-events-none absolute bottom-0 left-0 z-30 p-5 pr-20 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b6d9e7]">
          Dubai, United Arab Emirates · From The View, 240 m
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl">
          Palm Jumeirah
        </h1>
        <p className="mt-2 text-sm text-white/80">
          Click on the highlighted{" "}
          <strong className="font-semibold text-[#91eee4]">Dubai Marina</strong>{" "}
          to explore its buildings and flats
        </p>
        <button
          type="button"
          onClick={() => setTouring(true)}
          className={`pointer-events-auto mt-4 px-5 py-3 text-sm sm:text-base ${DRONE}`}
        >
          <DroneIcon /> Take the drone tour
        </button>
      </div>

      <p className="absolute bottom-2 right-16 z-30 rounded-md bg-black/45 px-2 py-0.5 text-[10px] text-white/80">
        Imagery:{" "}
        <a
          href={WIDE_CREDIT_URL}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-white"
        >
          NASA JSC, ISS065-E-746
        </a>
        , public domain
      </p>
    </main>
  );
}
