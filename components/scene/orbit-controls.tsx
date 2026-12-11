"use client";

import type { RefObject } from "react";
import { IconButton } from "../ui";
import { NextIcon, PrevIcon } from "../ui/icons";
import type { Turner } from "./orbit-layer";

/** The hint and the turn buttons (an eighth of the video each way). */
export function OrbitControls({ frames, turner }: { frames: number; turner: RefObject<Turner | null> }) {
  const by = Math.round(frames / 8);
  return (
    <div className="pointer-events-none absolute top-4 left-1/2 z-[1] flex -translate-x-1/2 items-center gap-2">
      <span className="pointer-events-auto"><IconButton label="Turn left" onClick={() => turner.current?.(-by)}><PrevIcon /></IconButton></span>
      <span className="rounded-full bg-black/55 px-3 py-1.5 text-xs text-white">Drag to turn the building</span>
      <span className="pointer-events-auto"><IconButton label="Turn right" onClick={() => turner.current?.(by)}><NextIcon /></IconButton></span>
    </div>
  );
}
