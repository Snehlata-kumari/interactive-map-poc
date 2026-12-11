import type { Camera } from "./chapters";

export interface Viewport { w: number; h: number }

/**
 * The size of an image box that covers the viewport, and the CSS transform (origin top left) that
 * puts `cam` at the centre, kept so the image always fills the screen. Both ends of a move are
 * clamped and the bounds are linear in (translate, scale), so the whole move stays in bounds.
 */
export function cover(view: Viewport, size: [number, number]) {
  const fit = Math.max(view.w / size[0], view.h / size[1]);
  return { w: size[0] * fit, h: size[1] * fit };
}

export function cameraTransform(view: Viewport, size: [number, number], cam: Camera) {
  const box = cover(view, size);
  const z = Math.max(1, cam.zoom);
  const axis = (focus: number, length: number, screen: number) =>
    Math.min(0, Math.max(screen - length * z, screen / 2 - (focus / 100) * length * z));
  const tx = axis(cam.x, box.w, view.w), ty = axis(cam.y, box.h, view.h);
  return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z.toFixed(4)})`;
}
