"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { rayAt, screenOf, toRad, wrap, type Look } from "./pano-math";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
// Each pixel's view ray (yaw / pitch / field of view) → longitude/latitude in the equirectangular image.
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fov,aspect;
void main(){float k=tan(fov*.5);vec3 d=normalize(vec3(v.x*k*aspect,v.y*k,-1.));
float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);
float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
gl_FragColor=texture2D(t,vec2(atan(d.x,-d.z)/6.28318+.5,.5-asin(clamp(d.y,-1.,1.))/3.14159));}`;
const MIN_FOV = 0.6, MAX_FOV = 1.9;
/** A click walks to the doorway nearest its direction, within this many degrees. */
const REACH = 35;

export interface PanoLink { label: string; yaw: number; pitch: number }

/** A 360° view of an equirectangular (2:1) image in WebGL: drag or arrow
 *  keys to look around, wheel or + / − to zoom. `links` are doorways to other
 *  rooms: rings in the scene, and a ring following the cursor walks to the
 *  doorway it points toward on click (as in a walk-through). */
export function Pano({ src, label, yaw = 0, links = [], onLink }: {
  src: string;
  label: string;
  /** Degrees from the image's centre to face on open. */
  yaw?: number;
  links?: PanoLink[];
  onLink?: (i: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const marks = useRef<(HTMLButtonElement | null)[]>([]);
  const look = useRef<Look>({ yaw: -toRad(yaw), pitch: 0, fov: 1.4 });
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext("webgl", { antialias: false });
    if (!gl) return;
    const shader = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    let loaded = false, frame = 0;

    /** Doorway rings follow the view (hidden behind the camera). */
    const place = () => {
      links.forEach((l, i) => {
        const m = marks.current[i];
        if (!m) return;
        const p = screenOf(look.current, toRad(l.yaw), toRad(l.pitch), el.clientWidth, el.clientHeight);
        m.style.visibility = p ? "visible" : "hidden";
        if (p) m.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      });
    };
    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const dpr = Math.min(2, devicePixelRatio);
        const w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
        if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
        gl.viewport(0, 0, w, h);
        if (!loaded) return;
        const { yaw: y, pitch, fov } = look.current;
        gl.uniform1f(u("yaw"), y);
        gl.uniform1f(u("pitch"), pitch);
        gl.uniform1f(u("fov"), fov);
        gl.uniform1f(u("aspect"), w / h || 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        place();
      });
    };
    redraw.current = draw;

    const img = new Image();
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      loaded = true;
      el.parentElement!.style.opacity = "1"; // fade in: walking into the next room
      draw();
    };
    img.src = src;

    /** The doorway a pointer position points toward, if any. */
    const target = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const ray = rayAt(look.current, e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      let best = -1, gap = REACH;
      links.forEach((l, i) => { const d = Math.abs(wrap(l.yaw - ray.yaw)); if (d < gap) { gap = d; best = i; } });
      return { ray, best };
    };
    // Drag to turn (speed follows the zoom); a click without a drag walks.
    let last: { x: number; y: number } | null = null, moved = 0;
    const turn = (dx: number, dy: number) => {
      const l = look.current, k = l.fov / el.clientHeight;
      l.yaw -= dx * k;
      l.pitch = Math.max(-1.45, Math.min(1.45, l.pitch + dy * k));
      draw();
    };
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); last = { x: e.clientX, y: e.clientY }; moved = 0; };
    const move = (e: PointerEvent) => {
      if (last) {
        moved += Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y);
        turn(e.clientX - last.x, e.clientY - last.y);
        last = { x: e.clientX, y: e.clientY };
      }
      const c = cursor.current;
      if (!c || !links.length) return;
      // The ring lies on the floor (flattened by how steeply it is seen), names the room it would walk to.
      const r = el.getBoundingClientRect(), { ray, best } = target(e);
      c.style.display = last && moved > 4 ? "none" : "block";
      c.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
      const ring = c.firstElementChild as HTMLElement;
      ring.style.transform = `translate(-50%, -50%) scaleY(${Math.max(0.3, Math.min(1, -Math.sin(toRad(ray.pitch)) * 2))})`;
      (c.lastElementChild as HTMLElement).textContent = best >= 0 ? links[best].label : "";
      el.style.cursor = best >= 0 ? "pointer" : "";
    };
    const up = (e: PointerEvent) => {
      if (last && moved <= 4 && onLink) {
        const { best } = target(e);
        if (best >= 0) onLink(best);
      }
      last = null;
    };
    const leave = () => { if (cursor.current) cursor.current.style.display = "none"; };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      look.current.fov = Math.max(MIN_FOV, Math.min(MAX_FOV, look.current.fov * Math.exp(e.deltaY * 0.001)));
      draw();
    };
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    const on: [string, EventListener][] = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", () => (last = null)], ["pointerleave", leave]] as [string, EventListener][];
    for (const [n, f] of on) el.addEventListener(n, f);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      for (const [n, f] of on) el.removeEventListener(n, f);
      el.removeEventListener("wheel", wheel);
      // No loseContext(): the canvas keeps its context, and a re-run (dev Strict Mode) needs it alive.
    };
  }, [src, links, onLink]);

  const key = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const l = look.current;
    const step: Record<string, () => void> = {
      ArrowLeft: () => (l.yaw -= 0.15), ArrowRight: () => (l.yaw += 0.15),
      ArrowUp: () => (l.pitch = Math.min(1.45, l.pitch + 0.1)), ArrowDown: () => (l.pitch = Math.max(-1.45, l.pitch - 0.1)),
      "+": () => (l.fov = Math.max(MIN_FOV, l.fov * 0.85)), "-": () => (l.fov = Math.min(MAX_FOV, l.fov / 0.85)),
    };
    if (!step[e.key]) return;
    e.preventDefault();
    e.stopPropagation();
    step[e.key]();
    redraw.current();
  };

  return (
    <div className="relative size-full overflow-hidden opacity-0 transition-opacity duration-500">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${label} (360°: drag or use the arrow keys to look around)`}
        tabIndex={0}
        onKeyDown={key}
        className="size-full cursor-grab touch-none outline-none select-none active:cursor-grabbing"
      />
      {links.map((l, i) => (
        <button
          key={l.label} ref={(b) => { marks.current[i] = b; }} type="button" data-i={i} aria-label={`Go to ${l.label}`}
          onClick={(e) => onLink?.(Number(e.currentTarget.dataset.i))}
          className="group absolute start-0 top-0 flex flex-col items-center gap-1.5"
          style={{ visibility: "hidden" }}
        >
          <span className="block size-12 scale-y-50 rounded-full border-[5px] border-white/90 bg-white/15 shadow-[0_0_12px_rgba(0,0,0,0.45)] transition-transform group-hover:scale-110 group-hover:scale-y-[0.55]" />
          <span className="rounded-full bg-black/60 px-2.5 py-0.5 text-xs whitespace-nowrap text-white">{l.label}</span>
        </button>
      ))}
      <div ref={cursor} className="pointer-events-none absolute start-0 top-0 hidden" aria-hidden>
        <span className="absolute block size-16 rounded-full border-[3px] border-white/80 shadow-[0_0_8px_rgba(0,0,0,0.5)]" />
        <span className="absolute top-6 -translate-x-1/2 rounded-full bg-black/60 px-2 text-xs whitespace-nowrap text-white empty:hidden" />
      </div>
      <span className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
        Drag to look around · click a ring to walk · scroll to zoom
      </span>
    </div>
  );
}
