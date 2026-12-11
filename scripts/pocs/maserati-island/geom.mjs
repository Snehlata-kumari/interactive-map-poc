/**
 * Plan geometry shared by the floor generators (plan.mjs: slab, oval.mjs:
 * oval tower), the drawing (plan-svg.mjs) and the 3D models (model.mjs).
 *
 * A floor is { box, plate, corridor?, core: [{ name, kind, poly }], title,
 * subtitle, units }, in metres on the plan (x right, y down). A unit:
 *   { id, n, type, outline,                         hotspot outline
 *     rooms:   [{ name, kind, poly, label, dims }],
 *     balconies: [{ poly, rail }],                  rail: open polyline (glass balustrade)
 *     walls:   [{ a, b, t, outer }],                half-thickness t, doors already cut out
 *     glass:   [{ a, b }],                          façade glazing
 *     doors:   [{ at, along, into, w }],            opening centre, wall direction, swing side
 *     items:   [{ key, at, face, w, d, wall }],     Poly Haven furniture (model.mjs FURNITURE);
 *                                                   face = facing direction; wall: `at` is on the
 *                                                   wall behind it (3D adds its real depth)
 *     boxes:   [{ at, face, w, d, y0, y1, mat }],   built-in fittings (counters, shower…)
 *     tag:     { at, text } }
 */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const len = (a) => Math.hypot(a[0], a[1]);
export const unit = (a) => mul(a, 1 / (len(a) || 1));
export const perp = ([x, y]) => [-y, x];
export const centroid = (pts) => mul(pts.reduce(add, [0, 0]), 1 / pts.length);

/** Union of [a, b] intervals, minus `gaps` (door openings, glazing). */
export function spans(list, gaps = []) {
  const s = [...list].sort((p, q) => p[0] - q[0]), out = [];
  for (const [a, b] of s) if (out.length && a <= out.at(-1)[1] + 1e-6) out.at(-1)[1] = Math.max(out.at(-1)[1], b); else out.push([a, b]);
  return out.flatMap(([a, b]) => {
    let parts = [[a, b]];
    for (const [g0, g1] of gaps) parts = parts.flatMap(([p, q]) => (g1 <= p || g0 >= q ? [[p, q]] : [[p, g0], [g1, q]].filter(([x, y]) => y - x > 0.05)));
    return parts;
  });
}

/** Corners of a w × d rectangle centred on `at`, its depth along `face`. */
export function footprint({ at, face, w, d }) {
  const n = unit(face), t = perp(n);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(at, add(mul(t, (i * w) / 2), mul(n, (j * d) / 2))));
}

/** Triangles (index triples) of a simple polygon, by ear clipping. */
export function triangulate(pts) {
  const area = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0);
  const idx = pts.map((_, i) => i);
  if (area < 0) idx.reverse();
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const inside = (p, a, b, c) => cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0;
  const out = [];
  let guard = 0;
  while (idx.length > 3 && guard++ < 10000) {
    for (let k = 0; k < idx.length; k++) {
      const [i, j, l] = [idx[(k + idx.length - 1) % idx.length], idx[k], idx[(k + 1) % idx.length]];
      const [a, b, c] = [pts[i], pts[j], pts[l]];
      if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((m) => m !== i && m !== j && m !== l && inside(pts[m], a, b, c))) continue;
      out.push([i, j, l]);
      idx.splice(k, 1);
      break;
    }
  }
  if (idx.length === 3) out.push(idx);
  return out;
}

/**
 * A room's own frame: `o` the middle of the wall at its back (towards the
 * core), `n` pointing out towards the façade, `t` across, `w` × `d` its size.
 * furnish() places furniture and fittings in it the same way on every plan.
 */
export function furnish(room, frame, doorAt) {
  const { o, n, t, w, d } = frame;
  const P = (u, v) => add(o, add(mul(t, u), mul(n, v)));
  const F = (deg) => { const a = (deg * Math.PI) / 180; return add(mul(t, Math.sin(a)), mul(n, Math.cos(a))); };
  const items = [], boxes = [];
  const item = (key, u, v, deg, iw, id, wall = false) => items.push({ key, at: P(u, v), face: F(deg), w: iw, d: id, wall });
  const box = (mat, u, v, bw, bd, y0, y1, deg = 0) => boxes.push({ mat, at: P(u, v), face: F(deg), w: bw, d: bd, y0, y1 });
  // Keep the side with the door clear: furniture goes to the other side.
  const away = doorAt === undefined ? -1 : doorAt > 0 ? -1 : 1;
  switch (room.kind) {
    case "living": {
      const sw = Math.min(2.2, w - 1);
      item("sofa", 0, 0, 0, sw, 0.95, true);
      item("coffee", 0, 1.9, 0, 1.1, 0.6);
      item("lounge", -(w / 2 - 0.65), 2.1, 90, 0.8, 0.85);
      item("console", 0, d - 0.35, 180, Math.min(1.8, w - 1.2), 0.45);
      item("plant", w / 2 - 0.45, d - 0.5, 0, 0.45, 0.45);
      box("rug", 0, 1.9, 2.4, 1.9, 0.005, 0.015);
      if (w > 6.5) {
        item("table", w / 2 - 1.4, 2.3, 0, 1.1, 1.1);
        for (const [du, dv, deg] of [[0, -0.75, 0], [0, 0.75, 180], [-0.75, 0, 90], [0.75, 0, 270]]) item("chair", w / 2 - 1.4 + du, 2.3 + dv, deg, 0.45, 0.5);
      }
      break;
    }
    case "master":
    case "bedroom": {
      const bw = room.kind === "master" ? 1.8 : w >= 2.8 ? 1.4 : 1.2;
      const bu = away * Math.min(0.35, Math.max(0, (w - bw) / 2 - 0.1));
      item("bed", bu, 0, 0, bw, 2.1, true);
      const nu = bu + away * (bw / 2 + 0.3);
      if (Math.abs(nu) + 0.25 < w / 2) item("night", nu, 0.25, 0, 0.45, 0.4);
      break;
    }
    case "studio":
      item("bed", w / 2 - 1.1, 0, 0, 1.6, 2.1, true);
      item("sofa", -(w / 2 - 0.6), 2.2, 90, 1.8, 0.95);
      item("plant", -(w / 2 - 0.45), d - 0.5, 0, 0.45, 0.45);
      if (w > 5.5) {
        item("table", -0.4, d - 1.7, 0, 1.1, 1.1);
        for (const [du, dv, deg] of [[0, -0.75, 0], [0, 0.75, 180], [-0.75, 0, 90], [0.75, 0, 270]]) item("chair", -0.4 + du, d - 1.7 + dv, deg, 0.45, 0.5);
        item("console", -(w / 2 - 0.3), 0.9, 90, 1.6, 0.45);
      }
      break;
    case "dining":
      item("table", 0, d / 2, 0, 1.1, 1.1);
      for (const [du, dv, deg] of [[0, -0.75, 0], [0, 0.75, 180], [-0.75, 0, 90], [0.75, 0, 270]]) item("chair", du, d / 2 + dv, deg, 0.45, 0.5);
      break;
    case "kitchen": {
      const cw = Math.min(w - 0.3, w * 0.8);
      box("cabinet", 0.1, 0.32, cw - 0.2, 0.6, 0, 0.86);
      box("counter", 0.1, 0.32, cw - 0.2, 0.62, 0.86, 0.9);
      box("cabinet", 0.1, 0.18, cw - 0.2, 0.33, 1.5, 2.2);
      item("stove", -(w / 2 - 0.55), 0, 0, 0.6, 0.6, true);
      break;
    }
    case "bath":
      box("white", away * (w / 2 - 0.55), 0.55, 0.9, 0.9, 0, 0.08);
      box("glass", away * (w / 2 - 1.02), 0.55, 0.02, 0.9, 0, 2);
      box("white", -away * (w / 2 - 0.35), 0.45, 0.4, 0.6, 0, 0.42);
      box("white", away * (w / 2 - 0.45), d - 0.35, 0.6, 0.45, 0, 0.85); // vanity, clear of the door's swing
      break;
    case "entry":
      box("cabinet", away * (w / 2 - 0.35), d / 2, 0.6, Math.min(1.6, Math.max(0.8, d - 1.6)), 0, 2.2);
      break;
    case "balcony":
      item("lounge", -(w / 2 - 0.7), d / 2, 0, 0.8, 0.85);
      item("plant", w / 2 - 0.4, d / 2, 0, 0.45, 0.45);
      break;
  }
  return { items, boxes };
}
