"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { BackIcon, ChevronIcon } from "@/components/ui/icons";
import { GLASS } from "../routes";
import type { Plan } from "./plans";
import {
  GEMINI_ROOM_IMAGES,
  geminiRoomImagesForPlan,
  type Credit,
} from "./rooms";

const ROUND = `grid size-11 place-items-center ${GLASS} rounded-full`;
interface Item {
  id: string;
  name: string;
  note: string;
  amenities: string[];
  src: string;
  credit: Credit;
}

/**
 * The supplied Gemini room images, with what each room has. Full-screen dialog: ←/→ step, Esc closes.
 */
export function PlotGallery({
  plan,
  title,
  room,
  onClose,
}: {
  plan: Plan;
  title: string;
  room?: string;
  onClose: () => void;
}) {
  const box = useRef<HTMLElement>(null);
  const items: Item[] = geminiRoomImagesForPlan(plan).map((image) => ({
    id: image.id,
    name: image.name,
    note: `${image.rect[2].toFixed(1)} × ${image.rect[3].toFixed(1)} m`,
    amenities: image.amenities,
    src: image.src,
    credit: image.credit,
  }));
  const selectedRoom = plan.rooms.find((entry) => entry.id === room);
  const selectedSource = selectedRoom
    ? GEMINI_ROOM_IMAGES[selectedRoom.kind]
    : undefined;
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      items.findIndex(
        (item) =>
          item.id === room || (!!selectedSource && item.src === selectedSource),
      ),
    ),
  );
  const item = items[index];
  const go = (i: number) => setIndex((i + items.length) % items.length);

  useEffect(() => box.current?.focus(), []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else return;
    e.preventDefault();
  };
  const onThumb = (e: React.MouseEvent<HTMLButtonElement>) =>
    go(Number(e.currentTarget.dataset.index));

  return (
    <section
      ref={box}
      role="dialog"
      aria-label={`${title}: room images`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 overflow-hidden bg-[#071c27] text-white outline-none"
    >
      <div
        key={item.id}
        className="absolute inset-0 motion-safe:animate-[tour-fade-in_0.5s_ease]"
      >
        <Image
          src={item.src}
          alt={
            item.amenities.length
              ? `${item.name}: ${item.amenities.join(", ")}`
              : item.name
          }
          fill
          sizes="100vw"
          loading="eager"
          className="object-cover"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/40" />

      <header className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`flex items-center gap-2 px-3 py-2.5 text-sm font-medium ${GLASS}`}
          >
            <BackIcon /> Floor plan
          </button>
        </div>
        <p className="text-right text-xs font-semibold uppercase tracking-[0.18em] text-[#91eee4]">
          {title}
          <br />
          <span className="text-white/70">
            {index + 1} / {items.length}
          </span>
        </p>
      </header>

      <div className="absolute inset-x-0 bottom-0 p-4 pb-6 sm:p-8">
        <h2
          className="text-3xl font-semibold tracking-tight drop-shadow sm:text-5xl"
          aria-live="polite"
        >
          {item.name}
        </h2>
        <p className="mt-1 text-sm text-white/80">{item.note}</p>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Features">
          {item.amenities.map((a) => (
            <li
              key={a}
              className="rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs font-medium backdrop-blur"
            >
              {a}
            </li>
          ))}
        </ul>
        <ul className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Rooms">
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                data-index={i}
                onClick={onThumb}
                aria-current={i === index}
                aria-label={it.name}
                className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 border-white/20 transition aria-[current=true]:border-[#91eee4] hover:border-white/60 focus-visible:outline-white sm:h-16 sm:w-24"
              >
                <Image
                  src={it.src}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[10px] text-white/65">
          Image:{" "}
          <a
            href={item.credit.url}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-white"
          >
            {item.credit.by}
          </a>
          , {item.credit.licence} · illustrative interior, not this apartment
        </p>
      </div>
    </section>
  );
}
