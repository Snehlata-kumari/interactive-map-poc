"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { PalmLife } from "../palm-life/palm-life";
import { cameraTransform, cover, type Viewport } from "./camera";
import type { Chapter } from "./chapters";

/** Enough pixels for the cover fit at the deepest zoom (≈ 1.7×), in landscape and portrait. */
export const SLIDE_SIZES = "max(170vw, 255vh)";

interface Props {
  chapter: Chapter;
  view: Viewport;
  /** The shot on screen (its camera flies); otherwise it holds still under the next one. */
  active: boolean;
  playing: boolean;
  onReady?: () => void;
  onFadedIn?: () => void;
}

/**
 * One shot of the tour, filling the screen. While active, the camera flies from `chapter.from` to
 * `chapter.to` over `chapter.seconds` (a Web Animation, so it pauses and resumes exactly). A new
 * slide fades in over the one before it.
 */
export function TourSlide({ chapter, view, active, playing, onReady, onFadedIn }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const flight = useRef<Animation | null>(null);
  const playingNow = useRef(playing);

  useEffect(() => {
    playingNow.current = playing;
    if (playing) flight.current?.play();
    else flight.current?.pause();
  }, [playing]);

  // (Re)create the flight; after a resize it continues from the same moment.
  const { w: vw, h: vh } = view;
  useEffect(() => {
    if (!active || !vw) return;
    const view = { w: vw, h: vh };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = cameraTransform(view, chapter.size, still ? chapter.to : chapter.from);
    const to = cameraTransform(view, chapter.size, chapter.to);
    const at = flight.current?.currentTime ?? 0;
    flight.current?.cancel();
    const anim = box.current!.animate([{ transform: from }, { transform: to }], {
      duration: chapter.seconds * 1000, easing: "cubic-bezier(0.45, 0, 0.35, 1)", fill: "forwards",
    });
    anim.currentTime = at;
    if (!playingNow.current) anim.pause();
    flight.current = anim;
  }, [active, vw, vh, chapter]);

  useEffect(() => () => flight.current?.cancel(), []);

  const { w, h } = cover(view, chapter.size);
  return (
    <div className="absolute inset-0 overflow-hidden animate-[tour-fade-in_1.4s_ease-in-out_both] motion-reduce:animate-none" onAnimationEnd={(e) => e.target === e.currentTarget && onFadedIn?.()}>
      <div
        ref={box}
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{ width: w, height: h, transform: view.w ? cameraTransform(view, chapter.size, chapter.from) : undefined }}
      >
        <Image src={chapter.image} alt={chapter.alt} fill sizes={SLIDE_SIZES} draggable={false} onLoad={onReady} className="select-none" />
        {chapter.life && <PalmLife />}
        {chapter.labels?.map((label, i) => (
          <span
            key={label.text}
            className={`absolute flex -translate-x-1/2 items-center opacity-0 ${label.below ? "flex-col-reverse" : "-translate-y-full flex-col"} transition-opacity duration-700 data-[on=true]:opacity-100`}
            data-on={active}
            style={{ left: `${label.x}%`, top: `${label.y}%`, transitionDelay: `${1.2 + i * 0.45}s` }}
          >
            <span className="whitespace-nowrap rounded-full border border-white/25 bg-[#071c27]/85 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-lg">{label.text}</span>
            <span className="h-3 w-px bg-white/70" />
            <span className="size-1.5 rounded-full bg-[#91eee4] ring-2 ring-[#91eee4]/30" />
          </span>
        ))}
      </div>
    </div>
  );
}
