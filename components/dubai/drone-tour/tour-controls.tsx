"use client";

import { PauseIcon, PlayIcon, ResetIcon, SkipBackIcon, SkipForwardIcon } from "@/components/ui/icons";
import { CHAPTERS } from "./chapters";

const ROUND = "grid place-items-center rounded-full transition focus-visible:outline-white";
const SKIP = `${ROUND} size-10 border border-white/25 bg-[#071c27]/60 text-white hover:bg-[#0b3a4c]/80 disabled:opacity-35`;
const MAIN = `${ROUND} size-12 bg-white text-[#071c27] shadow-lg shadow-black/30 hover:bg-[#dff8f5]`;

interface Props {
  index: number;
  /** Changes on every visit to a chapter, so its progress bar starts again. */
  visit: number;
  playing: boolean;
  ended: boolean;
  onToggle: () => void;
  onGo: (index: number) => void;
  /** The active chapter's time ran out. The progress bar is the tour's clock. */
  onChapterEnd: () => void;
}

/** Previous / play-pause / next, and one progress segment per chapter (click to jump). */
export function TourControls({ index, visit, playing, ended, onToggle, onGo, onChapterEnd }: Props) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" className={SKIP} onClick={() => onGo(index - 1)} disabled={index === 0} aria-label="Previous shot"><SkipBackIcon /></button>
      <button type="button" className={MAIN} onClick={onToggle} aria-label={ended ? "Replay the tour" : playing ? "Pause the tour" : "Play the tour"}>
        {ended ? <ResetIcon /> : playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <button type="button" className={SKIP} onClick={() => onGo(index + 1)} disabled={index === CHAPTERS.length - 1} aria-label="Next shot"><SkipForwardIcon /></button>

      <ol className="ml-1 flex min-w-0 flex-1 gap-1.5">
        {CHAPTERS.map((c, i) => (
          <li key={c.id} className="min-w-0 flex-1">
            <button type="button" onClick={() => onGo(i)} aria-label={`Shot ${i + 1}: ${c.title}`} aria-current={i === index ? "step" : undefined} className="group block w-full py-3 focus-visible:outline-white">
              <span className="block h-[3px] overflow-hidden rounded-full bg-white/25 transition group-hover:bg-white/45">
                {i < index && <span className="block h-full bg-white" />}
                {i === index && (
                  <span
                    key={visit}
                    className="block h-full origin-left bg-[#91eee4]"
                    style={{ animation: `tour-progress ${c.seconds}s linear forwards`, animationPlayState: playing ? "running" : "paused" }}
                    onAnimationEnd={onChapterEnd}
                  />
                )}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
