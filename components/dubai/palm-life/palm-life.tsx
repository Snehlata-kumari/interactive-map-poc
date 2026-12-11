"use client";

import { useEffect, useRef } from "react";
import { IMG_H, IMG_W } from "./geometry";
import { createScene } from "./simulation";

/** Seconds of traffic simulated before the first frame, so the road is already busy. */
const WARM_UP_S = 45;

/**
 * Life on the Palm photo: traffic on the trunk road, the monorail, boats in the lagoon and people
 * on the walkways. Drawn in image px inside the stage's image box, so it pans and zooms with the
 * photo. With reduced motion it shows one still, already-populated frame.
 */
export function PalmLife() {
  const root = useRef<SVGGElement>(null);

  useEffect(() => {
    const scene = createScene(root.current!);
    for (let t = 0; t < WARM_UP_S; t += 0.25) scene.update(0.25, false);
    scene.update(0);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => scene.dispose();

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      scene.update(Math.min(0.1, (now - last) / 1000)); // a hidden tab resumes without a jump
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); scene.dispose(); };
  }, []);

  return (
    <svg viewBox={`0 0 ${IMG_W} ${IMG_H}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="palm-car-shade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="0.3" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id="palm-wake" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g ref={root} />
    </svg>
  );
}
