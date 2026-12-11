"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { BackIcon } from "@/components/ui/icons";
import { LoadingOverlay } from "../loading-overlay";
import { CHAPTERS } from "./chapters";
import { TourControls } from "./tour-controls";
import { TourHud } from "./tour-hud";
import { TourMap } from "./tour-map";
import { SLIDE_SIZES, TourSlide } from "./tour-slide";
import { useViewport } from "./use-viewport";

// No backdrop blur here: over a moving photo it is recomputed every frame.
const GLASS = "rounded-xl border border-white/20 bg-[#071c27]/80 text-white shadow-lg shadow-black/10 transition hover:bg-[#0b3a4c] focus-visible:outline-white";
const LAST = CHAPTERS.length - 1;

/**
 * Full-screen drone flight over Palm Jumeirah: from orbit down the trunk to Atlantis, across the
 * fronds and the crescent, out to Burj Al Arab and Dubai Marina, and back up to the whole island.
 * Plays by itself; ←/→ change shot, Space pauses, Esc closes. Starts paused with reduced motion.
 */
export function DroneTour({ onClose }: { onClose: () => void }) {
  const view = useViewport();
  const dialog = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // Each visit to a shot gets a new key: its slide and progress bar start fresh.
  const [visit, setVisit] = useState(0);
  const [behind, setBehind] = useState<{ index: number; visit: number } | null>(null);
  const [readyVisit, setReadyVisit] = useState(-1);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [ended, setEnded] = useState(false);
  const running = playing && readyVisit === visit;

  useEffect(() => dialog.current?.focus(), []);

  function go(next: number) {
    if (next < 0 || next > LAST) return;
    setBehind({ index, visit });
    setIndex(next);
    setVisit(visit + 1);
    setEnded(false);
  }
  function toggle() {
    if (ended) { go(0); setPlaying(true); } else setPlaying(!playing);
  }
  function chapterEnd() {
    if (index < LAST) go(index + 1);
    else { setPlaying(false); setEnded(true); }
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else if (e.key === " " && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) toggle();
    else return;
    e.preventDefault();
  }

  const chapter = CHAPTERS[index];
  const upcoming = CHAPTERS[index + 1];
  return (
    <div ref={dialog} role="dialog" aria-modal="true" aria-label="Drone tour of Palm Jumeirah" tabIndex={-1} onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 overflow-hidden bg-[#071c27] text-white outline-none">
      {behind && <TourSlide key={behind.visit} chapter={CHAPTERS[behind.index]} view={view} active={false} playing={false} />}
      <TourSlide key={visit} chapter={chapter} view={view} active playing={running}
        onReady={() => setReadyVisit(visit)} onFadedIn={() => setBehind(null)} />
      {/* Fetch the next shot early, at the same size, so it is ready for the crossfade. */}
      {upcoming && <div className="invisible absolute inset-0" aria-hidden><Image src={upcoming.image} alt="" fill sizes={SLIDE_SIZES} /></div>}

      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[26rem] bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
      <TourHud chapter={chapter} index={index} total={CHAPTERS.length} playing={running} />

      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 sm:p-6">
        <button type="button" onClick={onClose} className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}>
          <BackIcon /> Back to the view
        </button>
        <p className="rounded-xl border border-white/15 bg-[#071c27]/75 px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b6d9e7]">
          Drone tour<span className="block text-sm normal-case tracking-normal text-white">Palm Jumeirah</span>
        </p>
      </header>

      <div className="absolute inset-x-0 bottom-0 z-20 p-4 sm:p-8">
        <div className="flex items-end justify-between gap-6">
          <div key={visit} className="max-w-xl animate-[tour-rise_0.9s_ease-out_0.35s_both] motion-reduce:animate-none" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#91eee4]">{chapter.kicker}</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl">{chapter.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/85 sm:text-base">{chapter.text}</p>
          </div>
          <div className="hidden shrink-0 md:block"><TourMap index={index} onGo={go} /></div>
        </div>
        <div className="mt-4 flex flex-col gap-1 sm:mt-6">
          <TourControls index={index} visit={visit} playing={running} ended={ended} onToggle={toggle} onGo={go} onChapterEnd={chapterEnd} />
          <p className="text-right text-[10px] text-white/65">
            Photo: <a href={chapter.credit.url} target="_blank" rel="noreferrer" className="underline hover:text-white">{chapter.credit.by}</a>
            {", "}
            {chapter.credit.licenceUrl
              ? <a href={chapter.credit.licenceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">{chapter.credit.licence}</a>
              : chapter.credit.licence}
          </p>
        </div>
      </div>

      <LoadingOverlay label="Preparing the drone" done={readyVisit >= 0} />
    </div>
  );
}
