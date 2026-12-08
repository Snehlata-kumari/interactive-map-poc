/**
 * Traces apartments on a scanned, colour-washed floor plan (the 1900s New
 * York plates tint each apartment pink or cream between dark walls).
 *
 * From a seed point inside each apartment: its tint, widened by half a wall
 * so rooms join across their inner walls and doors (two apartments meeting
 * at a wall have different tints, so they stay apart), the region around
 * the seed, closed over text and fixtures, grown over half the outer wall,
 * its outline traced and simplified. Points come back in percent of the image.
 */
import sharp from "sharp";

const WORK = 1400; // px: tracing width

/** Pixel tint: "pink", "cream" or null (wall, text, hall, page). */
function tint(r, g, b) {
  if (r < 205 || r - b < 20) return null;
  // Pink keeps more red over green than cream does, for the same warmth (even pale pink: ~0.55 vs ~0.3).
  return (r - g) / (r - b) >= 0.48 ? "pink" : "cream";
}

/** `file` (already cropped to the plate) → { [name]: points } for `seeds` = { name: [x%, y%] }. */
export async function traceUnits(file, seeds, { wall = 7, grow = 4, tolerance = 1.6 } = {}) {
  const { data, info } = await sharp(file).resize(WORK).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const kind = new Array(W * H);
  for (let i = 0; i < W * H; i++) kind[i] = tint(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const wide = {};
  for (const k of ["pink", "cream"]) wide[k] = dilate(kind.map((v) => (v === k ? 1 : 0)), W, H, wall);
  const out = {};
  for (const [name, [sx, sy]] of Object.entries(seeds)) {
    const seed = nearestTinted(kind, W, H, Math.round((sy / 100) * H) * W + Math.round((sx / 100) * W));
    let mask = region(wide[kind[seed]], W, H, seed);
    mask = erode(fillHoles(mask, W, H), W, H, Math.max(0, wall - grow));
    out[name] = simplify(outline(mask, W, H), tolerance).map(([x, y]) => [r2((x / W) * 100), r2((y / H) * 100)]);
  }
  return out;
}

const r2 = (v) => Math.round(v * 100) / 100;

function nearestTinted(kind, W, H, i) {
  if (kind[i]) return i;
  for (let d = 1; d < 30; d++)
    for (let dy = -d; dy <= d; dy++)
      for (let dx = -d; dx <= d; dx++) {
        const j = i + dy * W + dx;
        if (j >= 0 && j < W * H && kind[j]) return j;
      }
  throw new Error("trace: no tinted pixel near a seed");
}

/** The 4-connected region of `m` holding `seed`. */
function region(m, W, H, seed) {
  const mask = new Uint8Array(W * H), stack = [seed];
  mask[seed] = 1;
  while (stack.length) {
    const i = stack.pop(), x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
      if (j >= 0 && j < W * H && !mask[j] && m[j]) { mask[j] = 1; stack.push(j); }
  }
  return mask;
}

/** Square-kernel dilation (separable). */
function dilate(m, W, H, r) {
  const a = new Uint8Array(W * H), b = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let on = 0;
    for (let d = -r; d <= r && !on; d++) { const xx = x + d; if (xx >= 0 && xx < W && m[y * W + xx]) on = 1; }
    a[y * W + x] = on;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let on = 0;
    for (let d = -r; d <= r && !on; d++) { const yy = y + d; if (yy >= 0 && yy < H && a[yy * W + x]) on = 1; }
    b[y * W + x] = on;
  }
  return b;
}
const erode = (m, W, H, r) => invert(dilate(invert(m), W, H, r));
const invert = (m) => m.map((v) => 1 - v);

function fillHoles(m, W, H) {
  const outside = new Uint8Array(W * H), stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (i < 0 || i >= W * H || outside[i] || m[i]) continue;
    outside[i] = 1;
    const x = i % W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    stack.push(i - W, i + W);
  }
  return outside.map((v) => 1 - v);
}

/** Outer boundary of the largest region (Moore neighbour tracing). */
function outline(m, W, H) {
  let start = -1;
  for (let i = 0; i < W * H && start < 0; i++) if (m[i]) start = i;
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x];
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const pts = [];
  let x = start % W, y = Math.floor(start / W), d = 6;
  const sx = x, sy = y;
  do {
    pts.push([x, y]);
    let k = 0;
    for (; k < 8; k++) {
      const nd = (d + 6 + k) % 8, [dx, dy] = dirs[nd];
      if (at(x + dx, y + dy)) { x += dx; y += dy; d = nd; break; }
    }
    if (k === 8) break;
  } while ((x !== sx || y !== sy) && pts.length < W * H);
  return pts;
}

/** Douglas–Peucker on a closed ring. */
function simplify(pts, eps) {
  if (pts.length < 4) return pts;
  const far = pts.reduce((best, p, i) => (dist2(p, pts[0]) > dist2(pts[best], pts[0]) ? i : best), 0);
  return [...dp(pts.slice(0, far + 1), eps).slice(0, -1), ...dp([...pts.slice(far), pts[0]], eps).slice(0, -1)];
}
function dp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = segDist(pts[i], a, b);
    if (d > max) { max = d; idx = i; }
  }
  return max > eps ? [...dp(pts.slice(0, idx + 1), eps).slice(0, -1), ...dp(pts.slice(idx), eps)] : [a, b];
}
const dist2 = ([x1, y1], [x2, y2]) => (x1 - x2) ** 2 + (y1 - y2) ** 2;
function segDist(p, a, b) {
  const l = dist2(a, b);
  if (!l) return Math.sqrt(dist2(p, a));
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l));
  return Math.sqrt(dist2(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]));
}
