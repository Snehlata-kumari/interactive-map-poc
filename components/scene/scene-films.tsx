"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import type { SceneFilm } from "@/lib/schema";
import { playUnlessReducedMotion } from "../map/map-stage";
import { PANEL, cx } from "../ui";
import { CubeIcon, DroneIcon, MoonIcon, PauseIcon, PlayIcon } from "../ui/icons";

const ICONS: Record<NonNullable<SceneFilm["icon"]>, () => ReactNode> = { drone: DroneIcon, night: MoonIcon, film: PlayIcon };

/** scene.films: a strip of preview cards at the bottom centre (a map app's
 *  layer picker): the interactive scene first, then each film, each with
 *  its first frame, an icon and a label; the one on screen is ringed. */
export function FilmStrip({ films, image, value, onChange }: {
  films: SceneFilm[];
  /** The scene's own image: the Interactive card's preview. */
  image: string;
  /** The film playing, or null for the scene itself. */
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const cards = [{ id: "", label: "Interactive", poster: image as string | undefined, video: undefined as string | undefined, Icon: CubeIcon }, ...films.map((f) => ({ ...f, Icon: ICONS[f.icon ?? "film"] }))];
  return (
    <div
      role="group"
      aria-label="View"
      data-no-pan
      className={cx(PANEL, "pointer-events-auto absolute bottom-4 left-1/2 z-10 flex max-w-[calc(100%-2rem)] -translate-x-1/2 gap-1.5 overflow-x-auto p-1.5 [scrollbar-width:none]")}
    >
      {cards.map(({ id, label, poster, video, Icon }) => {
        const on = (value ?? "") === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            data-id={id}
            onClick={(e) => onChange(e.currentTarget.dataset.id || null)}
            className="group flex w-20 shrink-0 flex-col items-center gap-1 rounded-control p-1 sm:w-24"
          >
            <span className={cx("relative block aspect-video w-full overflow-hidden rounded-[6px] bg-surface-muted ring-2 transition", on ? "ring-brand" : "ring-transparent group-hover:ring-line")}>
              {poster && <Image src={poster} alt="" fill sizes="96px" className={cx("object-cover transition duration-300", !on && "group-hover:scale-105")} />}
              {!poster && video && <video src={`${video}#t=0.1`} preload="metadata" muted playsInline aria-hidden tabIndex={-1} className="absolute inset-0 size-full object-cover" />}
              <span className={cx("absolute start-1 top-1 grid size-5 place-items-center rounded-full [&_svg]:size-3", on ? "bg-brand text-white" : "bg-black/55 text-white")}>
                <Icon />
              </span>
            </span>
            <span className={cx("max-w-full truncate text-[11px] leading-tight", on ? "font-semibold text-brand" : "text-ink-muted group-hover:text-ink")}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The chosen film over the whole stage, looping (autoplay unless the visitor
 *  asked for less motion), and a caption at the top centre with its name and
 *  a pause / play button. */
export function FilmView({ film }: { film: SceneFilm }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const Icon = ICONS[film.icon ?? "film"];
  const toggle = () => {
    const v = ref.current;
    if (v) void (v.paused ? v.play() : v.pause());
  };
  return (
    <div data-no-pan className="absolute inset-0 bg-black">
      <video
        key={film.video}
        ref={(v) => { ref.current = v; playUnlessReducedMotion(v); }}
        src={film.video}
        poster={film.poster}
        aria-label={film.label}
        loop
        muted
        playsInline
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onClick={toggle}
        className="size-full cursor-pointer object-cover"
      />
      <div className={cx(PANEL, "absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full py-1 ps-3 pe-1 text-xs font-semibold")}>
        <span className="text-brand [&_svg]:size-4"><Icon /></span>
        {film.label}
        <button type="button" onClick={toggle} aria-label={paused ? "Play" : "Pause"} className="grid size-7 place-items-center rounded-full bg-brand text-white [&_svg]:size-3.5">
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      </div>
    </div>
  );
}
