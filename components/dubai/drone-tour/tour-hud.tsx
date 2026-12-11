import type { Chapter } from "./chapters";

const CORNER = "absolute size-7 border-white/55";

/** Camera-style frame: top corner marks, a recording light, the shot number and the altitude. */
export function TourHud({ chapter, index, total, playing }: { chapter: Chapter; index: number; total: number; playing: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
      <span className={`${CORNER} left-4 top-20 border-l-2 border-t-2 sm:left-6 sm:top-24`} />
      <span className={`${CORNER} right-4 top-20 border-r-2 border-t-2 sm:right-6 sm:top-24`} />
      <div className="absolute left-1/2 top-9 hidden -translate-x-1/2 items-center gap-3 font-mono sm:flex text-[11px] tracking-[0.2em] text-white/90 [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
        <span className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full bg-[#ff4d4d] ${playing ? "animate-pulse motion-reduce:animate-none" : "opacity-40"}`} />
          {playing ? "LIVE" : "PAUSED"}
        </span>
        <span>{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
        <span className="hidden sm:inline">ALT {chapter.altitude}</span>
      </div>
    </div>
  );
}
