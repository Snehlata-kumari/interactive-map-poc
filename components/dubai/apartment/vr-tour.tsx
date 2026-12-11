"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackIcon, ChevronIcon, CloseIcon } from "@/components/ui/icons";
import { LoadingOverlay } from "../loading-overlay";
import { GLASS, ROUTES } from "../routes";
import type { Plan } from "./plans";
import { PanoViewer } from "./pano-viewer";
import { ROOM_INFO, SCENES, panoSrc, type SceneId } from "./rooms";

/** Full-screen 360° tour using the existing equirectangular room panoramas. */
export function VrTour({
  plan,
  title,
  buildingId,
  onClose,
}: {
  plan: Plan;
  title: string;
  buildingId: string;
  onClose: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  const availableScenes = new Set(
    plan.rooms.map((room) => ROOM_INFO[room.kind].scene),
  );
  const ids = (Object.keys(SCENES) as SceneId[]).filter((id) =>
    availableScenes.has(id),
  );
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<number | null>(null);
  const [pin, setPin] = useState<number | null>(null);
  const id = ids[index];
  const scene = SCENES[id];
  const studio = plan.rooms.some((room) => room.kind === "studio");
  const name = (sceneId: SceneId) =>
    studio && sceneId === "master" ? "Studio" : SCENES[sceneId].name;
  const open = pin === null ? null : scene.pins[pin];
  const previousRoom = ids[(index + ids.length - 1) % ids.length];
  const nextRoom = ids[(index + 1) % ids.length];

  const go = (next: number) => {
    setIndex((next + ids.length) % ids.length);
    setPin(null);
  };
  const onReady = useCallback(() => setLoaded(index), [index]);
  const onPin = (e: React.MouseEvent<HTMLButtonElement>) =>
    setPin(Number(e.currentTarget.dataset.index));
  const onRoom = (e: React.MouseEvent<HTMLButtonElement>) =>
    go(Number(e.currentTarget.dataset.index));
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (open) setPin(null);
    else onClose();
  };

  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[role="application"]')?.focus();
  }, []);

  return (
    <section
      ref={box}
      role="dialog"
      aria-label={`${title}: 360° home tour`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 overflow-hidden bg-black text-white outline-none"
    >
      <Image
        src={panoSrc(scene.pano, false)}
        alt=""
        fill
        sizes="100vw"
        loading="eager"
        className="object-cover"
      />
      <PanoViewer
        key={id}
        scene={scene}
        label={name(id)}
        onPin={onPin}
        onReady={onReady}
      />
      <LoadingOverlay
        label={`Loading ${name(id).toLowerCase()} panorama`}
        done={loaded === index}
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-3 bg-gradient-to-b from-black/50 to-transparent p-4 sm:p-6">
        <div className="pointer-events-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}
          >
            <BackIcon /> Floor plan
          </button>
          <Link
            href={ROUTES.building(buildingId)}
            scroll={false}
            className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}
          >
            View building image
          </Link>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#91eee4]">
            {title} · 360° Home tour
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight drop-shadow sm:text-4xl">
            {name(id)}
          </h2>
          <p className="mt-1 text-xs text-white/75">
            Drag or swipe to look around · Use WASD or arrow keys · Pinch or
            scroll to zoom
          </p>
        </div>
      </header>

      <div className="pointer-events-none absolute inset-x-3 top-1/2 z-40 flex -translate-y-1/2 justify-between sm:inset-x-6">
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label={`Previous room: ${name(previousRoom)}`}
          className={`pointer-events-auto flex items-center gap-2 p-2 sm:px-3 sm:py-2.5 ${GLASS}`}
        >
          <span className="rotate-180">
            <ChevronIcon />
          </span>
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label={`Continue to ${name(nextRoom)}`}
          className={`pointer-events-auto flex items-center gap-2 p-2 sm:px-3 sm:py-2.5 ${GLASS}`}
        >
          <ChevronIcon />
        </button>
      </div>

      {open && (
        <div
          role="note"
          className="absolute left-3 top-24 z-40 w-[min(22rem,calc(100%-1.5rem))] rounded-2xl border border-white/20 bg-[#071c27]/90 p-4 shadow-2xl backdrop-blur sm:left-6"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-lg font-semibold">{open.label}</h3>
            <button
              type="button"
              onClick={() => setPin(null)}
              aria-label="Close details"
              className="grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-white"
            >
              <CloseIcon />
            </button>
          </div>
          <p className="mt-1 text-sm text-white/80">{open.detail}</p>
          {open.photo && (
            <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl">
              <Image
                src={open.photo}
                alt={open.label}
                fill
                sizes="352px"
                className="object-cover"
              />
            </div>
          )}
        </div>
      )}

      <nav
        aria-label="360° rooms"
        className="absolute inset-x-0 bottom-0 z-40 flex items-end justify-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-3 pb-7 sm:p-6 sm:pb-8"
      >
        <ul className="flex gap-2 overflow-x-auto">
          {ids.map((sceneId, i) => (
            <li key={sceneId}>
              <button
                type="button"
                data-index={i}
                onClick={onRoom}
                aria-current={i === index}
                aria-label={name(sceneId)}
                className="group w-24 shrink-0 overflow-hidden rounded-xl border-2 border-white/20 bg-black/40 text-left transition aria-[current=true]:border-[#91eee4] hover:border-white/60 focus-visible:outline-white sm:w-32"
              >
                <span className="relative block aspect-[3/2]">
                  <Image
                    src={panoSrc(SCENES[sceneId].pano, false)}
                    alt=""
                    fill
                    sizes="128px"
                    className="object-cover"
                  />
                </span>
                <span className="block truncate px-2 py-1 text-[11px] font-semibold">
                  {name(sceneId)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <p className="absolute bottom-1.5 right-3 z-40 text-[10px] text-white/70">
        360° photo:{" "}
        <a
          href={scene.credit.url}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-white"
        >
          {scene.credit.by}
        </a>
        , {scene.credit.licence} · illustrative interior, not this apartment
      </p>
    </section>
  );
}
