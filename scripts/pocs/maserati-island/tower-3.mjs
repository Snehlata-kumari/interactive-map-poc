/**
 * The corporate tower in videos/corporate-tower.mp4 (the team's clip,
 * 1280×720, 240 frames: a half orbit, low and looking up), measured by hand
 * on its frames as a row of faces (lib/orbit.mjs, shape "faces"): the west
 * face, the stone south-west corner, the sign face, the stone south-east
 * corner, the east face (the corners are faces of their own, at 45°: treating
 * them as part of the sign face bent the side floors). Per key frame, left to
 * right, the six edges between them (a face out of view has two equal
 * corners), each [x at the top, top of the highest floor, bottom of the
 * lowest (the lobby roof), x at the bottom] in px: the camera looks up, so
 * the edges lean in. Where a lower wing steps out (west at the start, east
 * at the end) the outer edge is used, so the units reach the building's sides.
 * A side face's far edge sits lower than its near corner (its floors run
 * down away from the camera), as the glass mullions show. The crown above and the lobby
 * below have no units.
 */
import fs from "node:fs";
import path from "node:path";

const W = 1280, H = 720, FLOORS = 16;
export const RAW_KEYS = [
  [0, [[455, 121, 580, 404], [561, 100, 570, 551], [603, 105, 570, 599], [765, 195, 570, 784], [780, 212, 570, 802], [780, 212, 570, 802]]],
  [30, [[457, 117, 577, 410], [545, 100, 570, 534], [626, 100, 570, 630], [768, 195, 570, 784], [780, 200, 570, 800], [780, 200, 570, 800]]],
  [60, [[495, 102, 570, 455], [534, 95, 568, 507], [592, 95, 568, 588], [762, 130, 568, 785], [795, 135, 568, 826], [795, 135, 568, 826]]],
  [90, [[497, 122, 575, 466], [497, 122, 575, 466], [551, 122, 575, 535], [747, 125, 575, 762], [789, 128, 575, 824], [789, 128, 575, 824]]],
  [120, [[482, 118, 558, 451], [482, 118, 558, 451], [516, 116, 558, 505], [712, 113, 558, 724], [774, 113, 558, 797], [774, 113, 558, 797]]],
  [150, [[477, 178, 558, 455], [477, 178, 558, 455], [502, 172, 558, 482], [661, 112, 558, 665], [752, 105, 558, 765], [815, 128, 558, 845]]],
  [180, [[502, 195, 560, 475], [502, 195, 560, 475], [502, 195, 560, 475], [619, 98, 560, 619], [715, 98, 560, 723], [827, 115, 564, 870]]],
  [210, [[519, 170, 562, 498], [519, 170, 562, 498], [519, 170, 562, 498], [598, 80, 562, 594], [694, 85, 562, 702], [836, 100, 566, 900]]],
  [239, [[523, 165, 565, 502], [523, 165, 565, 502], [523, 165, 565, 502], [590, 73, 565, 582], [682, 75, 565, 690], [852, 94, 569, 912]]],
];
/** Floor spacing per face (west, SW corner, sign face, SE corner, east) where the
 *  glass partitions show it differs from the tower's: the glass faces, seen up
 *  close and from below, spread their floors far more than the stone corners. */
const SPACING = {
  0: [2, 1.25, 1.25, 1.25, 1.25],
  30: [2, 1.25, 1.25, 1.25, 1.25],
};
const x = (v) => +((v / W) * 100).toFixed(2), y = (v) => +((v / H) * 100).toFixed(2);
/** Floor lines measured on the frames by lines-3.mjs: per key, per corner, [top, middle, bottom] slab y (px). */
const LINES_FILE = path.join(import.meta.dirname, "tower-3-lines.json");
const LINES = !process.env.TOWER_3_NO_LINES && fs.existsSync(LINES_FILE) ? JSON.parse(fs.readFileSync(LINES_FILE, "utf8")) : null;

/** @type {import("../../../lib/orbit.mjs").Tower} */
export const TOWER_3 = {
  shape: "faces",
  floors: FLOORS,
  spacing: 1.25, // looking up from the street: the lowest floor looks a quarter taller than the top one
  keys: RAW_KEYS.map(([frame, corners]) => ({
    frame,
    corners: corners.map(([xt, top, bottom, xb]) => [x(xt), y(top), y(bottom), x(xb)]),
    ...(SPACING[frame] && { spacing: SPACING[frame] }),
    ...(LINES?.[frame] && {
      lines: LINES[frame].lines.map((l) => l.map(y)),
      bows: LINES[frame].bows.map((b) => (Array.isArray(b) && b.length === 4 ? [b[0], ...b.slice(1).map(y)] : [0.5, 0, 0, 0])),
    }),
  })),
};
export const SIZE_3 = [W, H];
/** Units per floor across the faces, in the floor plan's order: one on the west face (0–100), one on
 *  each stone corner (100–200, 300–400), four across the sign face (200–300), one on the east face (400–500). */
export const SLOTS_3 = [[0, 100], [100, 200], [200, 225], [225, 250], [250, 275], [275, 300], [300, 400], [400, 500]];
