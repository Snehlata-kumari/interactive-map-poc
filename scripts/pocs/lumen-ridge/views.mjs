/**
 * Each tower's façade views ("Change View"): one fixed-camera stock clip per
 * view (a key of sources.mjs), shown unedited, its first frame as the still.
 *
 * The units are traced on that frame, in its pixels: each block is a quad
 * [top-left, top-right, bottom-right, bottom-left] split into `rows` floors
 * (the top row is floor `top`) and `cols` units of one `side` of the plan
 * (front by default; the first `cols` units of that side). A homography
 * keeps the rows in perspective. A block with `shape(floor, col)` traces each
 * unit itself instead (frame px). Floors above the tower's own are skipped.
 * `focus` (frame %) sets where the view opens; `flip` shows the clip mirrored
 * (blocks stay in the clip's own px; the build mirrors them); `label` names
 * the view (default "View n").
 */

/** A floor line through the slab undersides: [x, y] points, x ascending. */
const level = (y) => [[0, y], [1e4, y]];
function yAt(line, x) {
  const found = line.findIndex(([lx]) => lx >= x);
  const i = Math.max(1, found < 0 ? line.length - 1 : found);
  const [x0, y0] = line[i - 1], [x1, y1] = line[i];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}
const r1 = (n) => Math.round(n * 10) / 10;
/** One unit between floor lines `top` and `bottom` and x `x0`…`x1`, keeping
 *  the lines' own points between, so the outline follows a curved slab. */
function band(top, bottom, x0, x1) {
  const cut = (line) => [[x0, yAt(line, x0)], ...line.filter(([x]) => x > x0 && x < x1), [x1, yAt(line, x1)]];
  return [...cut(top), ...cut(bottom).reverse()].map(([x, y]) => [r1(x), r1(y)]);
}

/** v-tower-b (1280×720): the façade's left half = front units, right half =
 *  back, between the core (590–685) and the wings, whose slabs jut past the
 *  wall (242/1046 vs 268/1021). Slab undersides, roof first. */
const TOWER_B_SLABS = [176, 210, 247, 279, 311, 343, 374, 405, 437, 469, 501, 533, 566, 603];
function towerB(f, c, side) {
  const top = TOWER_B_SLABS[13 - f], bottom = TOWER_B_SLABS[14 - f], fin = bottom - 19;
  const xs = side === "front" ? [268, 365, 484, 590] : [685, 800, 920, 1021];
  const pts = band(level(top), level(bottom), xs[c], xs[c + 1]);
  if (side === "front" && c === 0) return [[268, top], ...pts.slice(1, -1), [242, bottom], [242, fin], [268, fin]];
  if (side === "back" && c === 2) return [...pts.slice(0, 2), [1021, fin], [1046, fin], [1046, bottom], ...pts.slice(3)];
  return pts;
}
const TOWER_B_BLOCKS = [
  { rows: 13, cols: 3, top: 13, shape: (f, c) => towerB(f, c, "front") },
  { rows: 13, cols: 3, top: 13, side: "back", shape: (f, c) => towerB(f, c, "back") },
];
/** v-tower-c: units in the two wings only (the glass core between them is
 *  the stair hall), a corner flat whose balconies jut past the wall and an
 *  inner flat per wing; front units left, back right. The tower reaches the
 *  top of the frame: open on its upper floors (focus). */
const TOWER_C_BLOCKS = [
  { rows: 16, cols: 2, top: 16, shape: (f, c) => towerC(f, c ? "inner" : "corner", "left") },
  { rows: 16, cols: 2, top: 16, side: "back", shape: (f, c) => towerC(f, c ? "corner" : "inner", "right") },
];

export const VIEWS = {
  "tower-a": [
    { clip: "f-a1", blocks: [{ q: [[1150, 245], [1660, 245], [1710, 1440], [1110, 1440]], rows: 7, cols: 3, top: 21 }] },
    { clip: "f-a2", blocks: [{ q: [[1100, 0], [2560, 0], [2560, 1440], [1100, 1440]], rows: 9, cols: 3, top: 12 }] },
  ],
  // Towers B and C: the team's clips (1280×720) as the front views; Tower
  // C's back view is the team's Tower B clip (its 13 floors = floors 1–13),
  // Tower B's a stock clip.
  "tower-b": [
    { clip: "v-tower-b", label: "Front View", blocks: TOWER_B_BLOCKS },
    // The Tower C clip as filmed (16 floors; Tower B's 13 fill the lower ones).
    { clip: "v-tower-c", label: "Back View", focus: [50, 25], blocks: TOWER_C_BLOCKS },
  ],
  "tower-c": [
    { clip: "v-tower-c", label: "Front View", focus: [50, 25], blocks: TOWER_C_BLOCKS },
    { clip: "v-tower-b", label: "Back View", blocks: TOWER_B_BLOCKS },
  ],
  "tower-d": [
    { clip: "f-d1", blocks: [{ q: [[960, 125], [1920, 85], [1920, 1030], [960, 1070]], rows: 9, cols: 4, top: 20 }] },
    { clip: "f-d2", blocks: [{ q: [[814, 155], [1255, 155], [1255, 835], [814, 835]], rows: 8, cols: 2, top: 34 }] },
  ],
  "tower-e": [
    { clip: "f-e1", blocks: [{ q: [[1060, 337], [1720, 337], [1720, 1012], [1060, 1012]], rows: 7, cols: 4, top: 34 }] },
    { clip: "f-e2", blocks: [{ q: [[514, 915], [1886, 915], [1886, 1270], [514, 1270]], rows: 5, cols: 4, top: 5 }] },
  ],
};

/** Homography from the unit square to a quad [tl, tr, br, bl]: (u, v) → [x, y]. */
export function quadMap([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, h = (dx1 * sy - sx * dy1) / d;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, e = y1 - y0 + g * y1, f = y3 - y0 + h * y3;
  return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (e * u + f * v + y0) / w]; };
}

/** Tower C (v-tower-c): one unit's outline on floor `f` (1–16), frame px.
 *  Floors are 25.13 px apart, slab of floor 1 at y 465. Balconies jut past
 *  the wall on the outer side (405/880 vs 416/869); the top floor's corner
 *  flats rise into the pergola penthouses, its inner flats stop at the roof. */
function towerC(f, kind, side) {
  const bottom = 465 - (f - 1) * 25.13, top = bottom - 25.13, rail = bottom - 11;
  const r = (n) => Math.round(n * 10) / 10;
  if (side === "left") {
    if (kind === "inner") return [[478, f === 16 ? 60 : top], [552, f === 16 ? 60 : top], [552, f === 16 ? 70 : top], [576, f === 16 ? 70 : top], [576, bottom], [478, bottom]].map(([x, y]) => [x, r(y)]);
    const t = f === 16 ? 42 : top;
    return [[416, t], [478, t], [478, bottom], [405, bottom], [405, rail], [416, rail]].map(([x, y]) => [x, r(y)]);
  }
  if (kind === "inner") return [[710, f === 16 ? 68 : top], [730, f === 16 ? 68 : top], [730, f === 16 ? 60 : top], [810, f === 16 ? 60 : top], [810, bottom], [710, bottom]].map(([x, y]) => [x, r(y)]);
  const t = f === 16 ? 42 : top;
  return [[810, t], [869, t], [869, rail], [880, rail], [880, bottom], [810, bottom]].map(([x, y]) => [x, r(y)]);
}
