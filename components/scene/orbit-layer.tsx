"use client";

import { useEffect, useRef, type RefObject } from "react";
import { ORBIT_AUTOPLAY } from "@/lib/config";
import type { Orbit } from "@/lib/schema";
import type { StageApi } from "../map/map-stage";
import { OrbitFrames } from "./orbit-frames";

/** Share of the video that one drag across the whole stage scrubs. */
const SCRUB = 0.6;
/** Autoplay (ORBIT_AUTOPLAY): frames per second, and how long it waits after the visitor turns it. */
const AUTO_FPS = 20, AUTO_IDLE_MS = 3000;

export type Turner = (byFrames: number) => void;

/**
 * The orbit video (`scene.orbit`), drawn in the stage's image box under the
 * hotspots: drag sideways (not zoomed in) and the camera circles the building
 * under the finger, with a little momentum when let go; it stops at the
 * video's ends. With ORBIT_AUTOPLAY it also turns by itself, back and forth
 * between the ends, pausing while dragged (resuming a few seconds later, the
 * way it was last turned), zoomed in, or while `hold` (a unit is open); not
 * with reduced motion. `onFrame` reports each frame once it is on screen, so
 * the scene draws its units on that frame. A tap still selects a unit.
 *
 * Frames are decoded straight onto a canvas (OrbitFrames, WebCodecs), which
 * keeps turning smooth; until that is ready, or where it isn't available,
 * the <video> is seeked instead (slower: ~10 frames a second).
 */
export function OrbitLayer({ orbit, poster, stage, onFrame, turner, hold = false }: {
  orbit: Orbit;
  poster: string;
  stage: RefObject<StageApi | null>;
  onFrame: (frame: number) => void;
  /** Set to a function that moves the camera by some frames (the arrow buttons). */
  turner: RefObject<Turner | null>;
  /** Pause autoplay (e.g. while a unit's card is open). */
  hold?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const held = useRef(hold);
  useEffect(() => { held.current = hold; }, [hold]);

  useEffect(() => {
    const v = ref.current!, canvas = canvasRef.current!, area = v.parentElement!.parentElement!, n = orbit.frames;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pos = 0, shown = 0, want = 0, busy = false, raf = 0;
    let start: { x: number; y: number; id: number; pos: number } | null = null, moving = false, swallow = false;
    let speed = 0, last = { x: 0, t: 0 };
    let dir = 1, idleUntil = 0, autoRaf = 0, autoT = 0;
    const pause = () => { idleUntil = performance.now() + AUTO_IDLE_MS; };
    let frames: OrbitFrames | null = null, disposed = false;
    const ready = () => !!frames || (Number.isFinite(v.duration) && v.duration > 0);
    const clamp = (f: number) => Math.min(n - 1, Math.max(0, f));

    // Seek one frame at a time; report it once it is on screen, then catch up.
    const seek = () => {
      busy = true;
      const f = want;
      v.addEventListener("seeked", () => {
        busy = false;
        shown = f;
        onFrame(f);
        if (want !== shown) seek();
      }, { once: true });
      v.currentTime = ((f + 0.5) / n) * v.duration;
    };
    const go = (p: number) => {
      pos = clamp(p);
      want = Math.round(pos);
      if (frames) frames.show(want);
      else if (!busy && want !== shown && ready()) seek();
    };
    OrbitFrames.open(orbit.video, canvas).then((fr) => {
      if (disposed) return fr.close();
      fr.onShown = (f) => {
        shown = f;
        canvas.style.visibility = "visible";
        onFrame(f);
      };
      fr.onFailed = () => {
        fr.close();
        frames = null;
        canvas.style.visibility = "hidden";
        go(pos);
      };
      frames = fr;
      fr.show(want);
    }, () => {}); // no WebCodecs: keep seeking the video
    turner.current = (by) => {
      cancelAnimationFrame(raf);
      pause();
      if (by) dir = Math.sign(by);
      const from = pos, t0 = performance.now(), ms = reduce ? 1 : 700;
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        go(from + by * (1 - (1 - p) ** 3));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (stage.current?.view.scale ?? 1) > 1.02 || !ready()) return;
      // Only on the map itself, not on its panels and buttons.
      if ((e.target as Element).closest("button, a, input, label, nav, section, aside, [role=dialog], [data-no-pan]")) return;
      cancelAnimationFrame(raf);
      pause();
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, pos };
      moving = false;
      speed = 0;
      last = { x: e.clientX, t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      // The button came up where we didn't hear it (e.g. outside the window): that drag is over.
      if (e.pointerType === "mouse" && e.buttons === 0) { start = null; moving = false; return; }
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      // Sideways is ours: the stage (listening on this same element) doesn't pan the map
      // meanwhile, so stopImmediatePropagation, not just stopPropagation. Up/down still pans.
      if (Math.abs(dx) >= Math.abs(dy)) e.stopImmediatePropagation();
      if (!moving && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        moving = true;
        try { area.setPointerCapture(e.pointerId); } catch {} // hear the release wherever it happens
      }
      if (!moving) return;
      e.stopImmediatePropagation();
      const perPx = (n * SCRUB) / area.clientWidth;
      // The building's face follows the finger.
      go(start.pos - dx * perPx);
      if (dx) dir = dx < 0 ? 1 : -1;
      const dt = e.timeStamp - last.t;
      if (dt > 0) speed = (-(e.clientX - last.x) * perPx) / dt;
      last = { x: e.clientX, t: e.timeStamp };
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      if (!moving) return;
      pause();
      // Not stopped: the stage must hear the release too, or it would think the
      // button is still down and pan the map on every later mouse move.
      swallow = true; // the click that ends a drag doesn't select a unit
      if (reduce || e.timeStamp - last.t > 80) return;
      // Momentum: keep going, slowing down, until the video's end.
      let t = performance.now();
      const step = (now: number) => {
        const dt = now - t;
        t = now;
        speed *= 0.94 ** (dt / 16);
        go(pos + speed * dt);
        if (Math.abs(speed) > 0.004 && pos > 0 && pos < n - 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const click = (e: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      e.stopPropagation();
      e.preventDefault();
    };
    // Autoplay: sweep to one end, then back, while nobody is turning it.
    const auto = (now: number) => {
      autoRaf = requestAnimationFrame(auto);
      const dt = autoT ? Math.min(100, now - autoT) : 0;
      autoT = now;
      if (start || now < idleUntil || held.current || (stage.current?.view.scale ?? 1) > 1.02 || !ready()) return;
      let p = pos + (dir * AUTO_FPS * dt) / 1000;
      if (p >= n - 1) { p = n - 1; dir = -1; } else if (p <= 0) { p = 0; dir = 1; }
      go(p);
    };
    if (ORBIT_AUTOPLAY && !reduce) autoRaf = requestAnimationFrame(auto);

    const on: [string, EventListener][] = [["pointerdown", down as EventListener], ["pointermove", move as EventListener], ["pointerup", up as EventListener], ["pointercancel", up as EventListener], ["click", click as EventListener]];
    for (const [k, f] of on) area.addEventListener(k, f, true);
    const turnerRef = turner;
    return () => {
      disposed = true;
      frames?.close();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(autoRaf);
      turnerRef.current = null;
      for (const [k, f] of on) area.removeEventListener(k, f, true);
    };
  }, [orbit, stage, onFrame, turner]);

  return (
    <>
      <video
        ref={ref} src={orbit.video} poster={poster} muted playsInline preload="metadata" aria-hidden
        className="pointer-events-none absolute inset-0 size-full object-fill"
      />
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none invisible absolute inset-0 size-full" />
    </>
  );
}
