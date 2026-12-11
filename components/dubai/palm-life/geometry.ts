/**
 * Where things can move in /palm-jumeirah/palm-jumeirah-view.jpg, measured on the photo itself.
 * Positions are image percent (x across, y down); drawing happens in image px (5979 × 3986).
 *
 * The trunk road recedes to a vanishing line at y ≈ VY, so sizes scale with (y − VY): a 3.6 m lane
 * is 0.0433·(y − VY)/4 % of the width. A metre *along* the line of sight is shorter than one across
 * it (ALONG), more so in the distance.
 */
export const IMG_W = 5979;
export const IMG_H = 3986;
export const toPx = (x: number, y: number): [number, number] => [(x * IMG_W) / 100, (y * IMG_H) / 100];

const VY = 4.1;
const laneWidth = (y: number) => (0.0433 * (y - VY)) / 4;
/** Image px per metre, across the view, at depth y. */
export const pxPerM = (y: number) => (laneWidth(y) * IMG_W) / 100 / 3.6;
/** Foreshortening of a metre along the line of sight (measured on cars: 0.45 near, less far away). */
export const along = (y: number) => 0.448 * Math.sqrt(Math.max(0.05, (y - VY) / 77.9));
/** Ground metres covered by one image px in image direction (ux, uy) at depth y. */
export const metresPerPx = (ux: number, uy: number, y: number) =>
  Math.hypot(ux, uy / along(y)) / pxPerM(y);

/** A path on the image: x (percent) as a function of y (percent). */
export type Track = (y: number) => number;

/** Northbound carriageway (right of the monorail, away from the camera), lane 0 = fast lane. */
export const NORTH_LANES: Track[] = [0, 1, 2, 3].map((i) => (y: number) =>
  48.25 + (83 - y) * 0.165 + laneWidth(y) * (i + 0.5) * 1.02 + (0.15 * (y - 31)) / 52);
/** Southbound carriageway (left of the monorail, towards the camera), lane 0 = fast lane. */
export const SOUTH_LANES: Track[] = [0, 1, 2].map((i) => (y: number) =>
  47.78 + (75 - y) * 0.19 - laneWidth(y) * (0.25 + i) + (0.25 * Math.max(0, y - 45)) / 37);
/** The two monorail guideway beams between the carriageways. */
export const MONORAIL: Track[] = [
  (y) => 46.6 + (82 - y) * 0.19,
  (y) => 46.6 + (82 - y) * 0.19 + 0.0103 * (y - VY),
];

/**
 * The photo caught southbound traffic waiting at a red light (stop line y ≈ 71.5). Where each live
 * southbound lane's cars stop: just behind the last waiting car in the photo (centre y, percent).
 */
export const SOUTH_QUEUE = [62.85, 62.1, 67.5];

/** Traffic disappears into / comes out of the tunnel under the crescent here. */
export const TUNNEL_Y = 31.3;
/** Just below the photo, so traffic drives in and out of frame. */
export const FRAME_END_Y = 102;
/** The monorail curves onto the Atlantis bridge above this line. */
export const MONORAIL_END_Y = 29.6;

/** Paved walkways (image percent), each walked end to end. */
export const WALKWAYS: [number, number][][] = [
  [[52.4, 90.5], [51.6, 99.8]],
  [[52.75, 91], [52.15, 99.8]],
  [[40.0, 88.8], [37.5, 99.0]],
];

/** Open lagoon water in front of Atlantis, clear of beaches, islands and the bridge piers. */
export const BOAT_LANES = [
  { y: 26.8, x0: 2, x1: 49 },
  { y: 27.3, x0: 2, x1: 27 },
  { y: 25.6, x0: 76, x1: 98 },
  { y: 26.3, x0: 74, x1: 99 },
];

/**
 * The elliptical footbridge over the trunk road, cut from the photo (with its banner) as a
 * transparent patch, image px. Drawn above the traffic so cars pass underneath it.
 */
export const OVERPASS_PATCH = { src: "/palm-jumeirah/palm-overpass.png", x: 3025, y: 1965, width: 287, height: 130 };

/** Image-space tangent of a track at y (px per 1 % of y), its rotation and ground metres per 1 %. */
export function trackFrame(track: Track, y: number) {
  const dx = ((track(y + 0.05) - track(y - 0.05)) / 0.1) * (IMG_W / 100);
  const dy = IMG_H / 100;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  return {
    /** Degrees that turn a sprite's +y axis onto the track direction. */
    angle: (Math.atan2(-dx, dy) * 180) / Math.PI,
    /** px per metre along the track, relative to pxPerM (the sprite's length scale). */
    lengthScale: 1 / Math.hypot(ux, uy / along(y)),
    /** Ground metres per 1 % of y. */
    metresPerPercent: len * metresPerPx(ux, uy, y),
  };
}
