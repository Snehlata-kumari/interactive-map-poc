"use client";

import Image from "next/image";
import { CAMERA_AT, CHAPTERS } from "./chapters";

const ORBIT = CHAPTERS[0];
const SPREAD = 0.32; // half the view cone, radians

/**
 * Mini-map on the orbit photo: where the drone is (The View) and where it is looking, plus a button
 * on every shot's subject to fly there. In the orbit chapters it frames the whole island instead.
 */
export function TourMap({ index, onGo }: { index: number; onGo: (index: number) => void }) {
  const chapter = CHAPTERS[index];
  const fromOrbit = chapter.image === ORBIT.image;
  const [cx, cy] = [CAMERA_AT[0] * 1.6, CAMERA_AT[1]];
  const [tx, ty] = [chapter.target[0] * 1.6, chapter.target[1]];
  const heading = Math.atan2(ty - cy, tx - cx), reach = Math.hypot(tx - cx, ty - cy) + 6;
  const ray = (a: number) => `${(cx + Math.cos(a) * reach).toFixed(1)},${(cy + Math.sin(a) * reach).toFixed(1)}`;

  return (
    <nav aria-label="Tour map" className="relative aspect-[16/10] w-56 overflow-hidden rounded-xl border border-white/25 shadow-2xl shadow-black/40 lg:w-64">
      <Image src={ORBIT.image} alt="" fill sizes="256px" className="object-cover opacity-90" />
      <svg viewBox="0 0 160 100" className="absolute inset-0 size-full" aria-hidden>
        {fromOrbit ? (
          <rect x="40" y="3" width="64" height="66" rx="4" fill="none" stroke="#91eee4" strokeWidth="1.2" strokeDasharray="4 3" className="animate-pulse motion-reduce:animate-none" />
        ) : (
          <g className="transition-all duration-700">
            <polygon points={`${cx},${cy} ${ray(heading - SPREAD)} ${ray(heading + SPREAD)}`} fill="#91eee4" fillOpacity="0.28" stroke="#91eee4" strokeOpacity="0.8" strokeWidth="0.6" />
            <circle cx={cx} cy={cy} r="2.6" fill="#071c27" stroke="#91eee4" strokeWidth="1.2" />
          </g>
        )}
      </svg>
      {CHAPTERS.map((c, i) => c.image === ORBIT.image ? null : (
        <button
          key={c.id}
          type="button"
          onClick={() => onGo(i)}
          aria-label={`Fly to ${c.title}`}
          aria-current={i === index ? "step" : undefined}
          title={c.title}
          className="absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-[#071c27]/80 text-[10px] font-bold text-white transition hover:scale-110 hover:bg-[#0b3a4c] focus-visible:outline-white aria-[current=step]:border-[#91eee4] aria-[current=step]:bg-[#91eee4] aria-[current=step]:text-[#071c27]"
          style={{ left: `${Math.min(95, c.target[0])}%`, top: `${c.target[1]}%` }}
        >
          {i + 1}
        </button>
      ))}
      <button type="button" onClick={() => onGo(0)} className="absolute left-1.5 top-1.5 rounded-md bg-[#071c27]/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90 hover:bg-[#071c27] focus-visible:outline-white">
        Whole Palm
      </button>
    </nav>
  );
}
