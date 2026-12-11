"use client";

import { useEffect, useRef } from "react";
import { type Pin, type Scene, panoSrc } from "./rooms";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec3 cam;uniform float aspect;
void main(){float k=tan(cam.z*.5);vec3 d=normalize(vec3(v.x*k*aspect,v.y*k,1.));
float cp=cos(cam.y),sp=sin(cam.y),cy=cos(cam.x),sy=sin(cam.x);
d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
gl_FragColor=texture2D(t,vec2(.5+atan(d.x,d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.1415927));}`;
const RAD = Math.PI / 180;
const FOV: [number, number] = [35, 100];
/** Keyboard camera direction, in the same x/y convention used by `look`. */
const CAMERA_CONTROLS: Record<string, [number, number]> = {
  ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40],
  KeyA: [40, 0], KeyD: [-40, 0], KeyW: [0, 40], KeyS: [0, -40],
};
const KEYBOARD_LOOK_PX_PER_MS = 0.2;

/**
 * A 360° room (equirectangular photo) drawn with WebGL: drag, arrows or WASD move the camera,
 * wheel / pinch / + − to zoom, gentle turn when idle (not with reduced motion). Pins are buttons
 * kept over their spot every frame. Remount (key) per scene.
 */
export function PanoViewer({ scene, label, onPin, onReady }: { scene: Scene; label: string; onPin: (e: React.MouseEvent<HTMLButtonElement>) => void; onReady: () => void }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A fresh canvas per run: its context is released on cleanup, so it can't be reused.
    const el = root.current!, cv = document.createElement("canvas");
    cv.className = "absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing";
    el.prepend(cv);
    const gl = cv.getContext("webgl", { antialias: false });
    if (!gl) {
      onReady(); // no WebGL: the room photo behind stays as a still
      return () => cv.remove();
    }
    const cam = { yaw: scene.start[0] * RAD, pitch: scene.start[1] * RAD, fov: 80 * RAD };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let idle = performance.now(), raf = 0, ready = false, dead = false, lastFrame = performance.now();
    const pressed = new Set<string>();

    const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    const uCam = gl.getUniformLocation(prog, "cam"), uAspect = gl.getUniformLocation(prog, "aspect");
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);

    const load = (src: string) => new Promise<void>((done) => {
      const img = new Image();
      img.onload = () => { if (!dead) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); ready = true; } done(); };
      img.onerror = () => done();
      img.src = src;
    });
    const big = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 && innerWidth * devicePixelRatio > 1600;
    void load(panoSrc(scene.pano, false)).then(() => { if (!dead) onReady(); if (big && !dead) void load(panoSrc(scene.pano, true)); });

    const pins = [...el.querySelectorAll<HTMLElement>("[data-pin]")];
    const place = (W: number, H: number) => {
      const k = Math.tan(cam.fov / 2), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      scene.pins.forEach((p: Pin, i) => {
        const lat = p.pitch * RAD, lon = p.yaw * RAD;
        const X = Math.cos(lat) * Math.sin(lon), Y = Math.sin(lat), Z = Math.cos(lat) * Math.cos(lon);
        const x = X * cy - Z * sy, z0 = X * sy + Z * cy;
        const y = Y * cp - z0 * sp, z = Y * sp + z0 * cp;
        const sx = (x / (z * k * (W / H)) + 1) / 2 * W, syy = (1 - y / (z * k)) / 2 * H;
        const show = z > 0.15 && sx > -40 && sx < W + 40 && syy > -40 && syy < H + 40;
        pins[i].style.transform = `translate(${sx}px, ${syy}px)`;
        pins[i].style.visibility = show ? "visible" : "hidden";
      });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const elapsed = Math.min(50, now - lastFrame);
      lastFrame = now;
      const W = el.clientWidth, H = el.clientHeight, dpr = Math.min(devicePixelRatio, 2);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      if (cv.height !== Math.round(H * dpr)) cv.height = Math.round(H * dpr);
      let dx = 0, dy = 0;
      pressed.forEach((code) => {
        const direction = CAMERA_CONTROLS[code];
        if (direction) { dx += direction[0]; dy += direction[1]; }
      });
      if (dx || dy) {
        const unit = Math.hypot(dx, dy) || 1;
        const per = cam.fov / Math.max(el.clientHeight, 1);
        cam.yaw -= (dx / unit) * per * elapsed * KEYBOARD_LOOK_PX_PER_MS;
        cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch + (dy / unit) * per * elapsed * KEYBOARD_LOOK_PX_PER_MS));
        idle = now;
      }
      if (!still && now - idle > 5000) cam.yaw += 0.0006;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform3f(uCam, cam.yaw, cam.pitch, cam.fov);
      gl.uniform1f(uAspect, W / H);
      if (ready) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      place(W, H);
    };
    raf = requestAnimationFrame(frame);

    const look = (dx: number, dy: number) => {
      const per = cam.fov / el.clientHeight;
      cam.yaw -= dx * per;
      cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch + dy * per));
      idle = performance.now();
    };
    const zoom = (f: number) => { cam.fov = Math.max(FOV[0] * RAD, Math.min(FOV[1] * RAD, cam.fov * f)); idle = performance.now(); };
    const down = new Map<number, [number, number]>();
    let spread = 0;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("[data-pin]")) return;
      el.focus({ preventScroll: true });
      cv.setPointerCapture(e.pointerId);
      down.set(e.pointerId, [e.clientX, e.clientY]);
      spread = 0;
    };
    const onMove = (e: PointerEvent) => {
      const last = down.get(e.pointerId);
      if (!last) return;
      if (down.size === 1) look(e.clientX - last[0], e.clientY - last[1]);
      down.set(e.pointerId, [e.clientX, e.clientY]);
      if (down.size === 2) {
        const [a, b] = [...down.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (spread) zoom(spread / d);
        spread = d;
      }
    };
    const onUp = (e: PointerEvent) => { down.delete(e.pointerId); spread = 0; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); };
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest("[data-pin]") && (e.key === "Enter" || e.key === " ")) return;
      if (CAMERA_CONTROLS[e.code]) pressed.add(e.code);
      else if (e.key === "+" || e.key === "=") zoom(0.85);
      else if (e.key === "-") zoom(1 / 0.85);
      else return;
      e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => { pressed.delete(e.code); };
    const clearPressed = () => pressed.clear();
    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onUp);
    cv.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("keydown", onKey);
    // Key-up can happen after focus moves to a tour control outside this viewer.
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearPressed);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onUp);
      cv.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearPressed);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      cv.remove();
    };
  }, [scene, onReady]);

  return (
    <div ref={root} tabIndex={0} role="application" aria-roledescription="360° view" aria-label={`${label}. Drag or hold W, A, S and D to move the camera. W and S tilt the camera; A and D turn it. Arrow keys also look around. Use plus and minus to zoom.`} className="absolute inset-0 overflow-hidden outline-none">
      {scene.pins.map((p, i) => (
        <button
          key={p.label}
          type="button"
          data-pin
          data-index={i}
          onClick={onPin}
          className="group invisible absolute left-0 top-0 -ml-3.5 -mt-3.5 flex items-center gap-2 focus-visible:outline-none"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-white bg-[#071c27]/60 shadow-lg backdrop-blur group-hover:bg-[#91eee4] group-focus-visible:bg-[#91eee4] group-focus-visible:ring-2 group-focus-visible:ring-white">
            <span className="size-2 rounded-full bg-white group-hover:bg-[#071c27] group-focus-visible:bg-[#071c27] motion-safe:animate-pulse" />
          </span>
          <span className="whitespace-nowrap rounded-md bg-[#071c27]/75 px-2 py-1 text-xs font-semibold text-white shadow backdrop-blur">{p.label}</span>
        </button>
      ))}
    </div>
  );
}
