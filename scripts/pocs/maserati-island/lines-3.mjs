#!/usr/bin/env node
/**
 * Measures where the corporate tower's floor lines run (videos/corporate-tower.mp4,
 * tower-3.mjs) and writes tower-3-lines.json, which tower-3.mjs reads: per key
 * frame, per edge, the y of the top slab, the middle one and the bottom one (px),
 * through which lib/orbit.mjs runs a perspective spacing. Run it again whenever
 * the video or the hand-measured corners change.
 *
 *   node scripts/pocs/maserati-island/lines-3.mjs [--stills <dir>]
 *
 * Each key frame is decoded (scrub.mjs, headless Chrome; or PNGs f000.png … from
 * --stills). The floor lines start on the sign face's corner (the hand-measured
 * top, bottom and spacing there), then are carried outward edge by edge:
 * - across a glass face, at the tilt its mullions show (the slope at which the
 *   face's projection profile is sharpest), smoothed as one vanishing point;
 * - across a stone corner, along the band each line starts on (its two facets
 *   form a chevron, so no single tilt fits).
 * A face too narrow to read (seen edge-on) keeps the hand-measured far edge.
 * A stone corner's bands also bend across it (two facets meeting at a crease):
 * `bows` keeps, per corner face, [crease 0–1 across, how far the band runs off
 * the straight line there at the top, middle and bottom slab (px; down is +)].
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { slab } from "../../../lib/orbit.mjs";
import { makeScrubbable } from "./scrub.mjs";
import { RAW_KEYS, SIZE_3, TOWER_3 } from "./tower-3.mjs";

const N = TOWER_3.floors, OUT = path.join(import.meta.dirname, "tower-3-lines.json");
/** The edge the lines start from, per key frame (the sign face's nearer corner). */
const ANCHOR = { 0: 2, 30: 2, 60: 2, 90: 3, 120: 3, 150: 3, 180: 3, 210: 3, 239: 3 };
/** Narrower than this (px), a face is read off the hand-measured corners: glass shows too little tilt, stone too short a band. */
const STONE = new Set([1, 3]), NARROW = 85, NARROW_STONE = 60;

async function stills() {
  const i = process.argv.indexOf("--stills");
  if (i > 0) {
    const dir = process.argv[i + 1];
    return new Map(fs.readdirSync(dir).filter((f) => /^f\d+\.png$/.test(f)).map((f) => [+f.slice(1, -4), fs.readFileSync(path.join(dir, f))]));
  }
  const input = path.join(import.meta.dirname, "../../../public/projects/maserati-island/videos/corporate-tower.mp4");
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "lines-3-")), "scratch.mp4");
  return (await makeScrubbable({ input, out, size: SIZE_3, stillEvery: 1 })).stills;
}

/** y(k) = (a + b k) / (1 + c k) through the points, least squares (linearised). */
function projective(ys) {
  const rows = ys.map((y, k) => [1, k, -k * y]);
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
  const v = [0, 1, 2].map((i) => rows.reduce((s, r, k) => s + r[i] * ys[k], 0));
  const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const d = det(m), p = [0, 1, 2].map((c) => det(m.map((r, i) => r.map((x, j) => (j === c ? v[i] : x)))) / d);
  return (k) => (p[0] + p[1] * k) / (1 + p[2] * k);
}

/** [top, middle, bottom] of the floor lines on every edge of one frame. */
async function measure(png, frame, corners) {
  const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => data[Math.min(info.height - 1, Math.max(0, y)) * info.width + Math.min(info.width - 1, Math.max(0, x))];
  const I = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    return (px(x0, y0) * (1 - fx) + px(x0 + 1, y0) * fx) * (1 - fy) + (px(x0, y0 + 1) * (1 - fx) + px(x0 + 1, y0 + 1) * fx) * fy;
  };
  const edgeX = (e, y) => { const [xt, t, b, xb] = corners[e]; return xt + ((xb - xt) * (y - t)) / (b - t); };
  const width = (e, f) => Math.min(Math.abs(corners[f][0] - corners[e][0]), Math.abs(corners[f][3] - corners[e][3]));
  const a = ANCHOR[frame], key = TOWER_3.keys.find((k) => k.frame === frame);
  const spacing = Array.isArray(key.spacing) ? key.spacing[Math.min(a, key.spacing.length - 1)] : (key.spacing ?? TOWER_3.spacing);
  const ys = { [a]: Array.from({ length: N + 1 }, (_, k) => corners[a][1] + (corners[a][2] - corners[a][1]) * slab({ ...TOWER_3, spacing }, k)) };
  const settle = (to, res) => { const f = projective(res); ys[to] = res.map((_, k) => f(k)); };

  // Across glass: each line's tilt from the sharpest projection profile, then tilt
  // as a straight function of height (lines meeting at one vanishing point).
  const glass = (from, to) => {
    const found = [];
    for (let k = 0; k <= N; k++) {
      const yP = ys[from][k], xP = edgeX(from, yP), w = edgeX(to, yP) - xP;
      const H = Math.max(10, Math.abs(ys[from][Math.min(N, k + 1)] - ys[from][Math.max(0, k - 1)]) / 2);
      let best = null;
      for (let s = -0.9; s <= 0.9; s += 0.004) {
        let prev = null, v = 0;
        for (let o = -H; o <= H; o++) {
          let sum = 0, n = 0;
          for (let t = 0.1; t <= 0.9; t += 0.02) { const x = xP + w * t; sum += I(x, yP + o + s * (x - xP)); n++; }
          if (prev !== null) v += (sum / n - prev) ** 2;
          prev = sum / n;
        }
        if (!best || v > best.v) best = { v, s };
      }
      found.push({ y: yP, s: best.s });
    }
    const line = (pts) => {
      const n = pts.length, my = pts.reduce((s, p) => s + p.y, 0) / n, ms = pts.reduce((s, p) => s + p.s, 0) / n;
      const b = pts.reduce((s, p) => s + (p.y - my) * (p.s - ms), 0) / pts.reduce((s, p) => s + (p.y - my) ** 2, 0);
      return (y) => ms + b * (y - my);
    };
    let f = line(found);
    f = line([...found].sort((p, q) => Math.abs(p.s - f(p.y)) - Math.abs(q.s - f(q.y))).slice(0, Math.ceil(found.length * 0.7)));
    settle(to, ys[from].map((yP) => { const xP = edgeX(from, yP), s = f(yP); let y = yP; for (let i = 0; i < 6; i++) y = yP + s * (edgeX(to, y) - xP); return y; }));
  };

  // Across stone: follow the band edge each line starts on, ≤ 1 px per 2 px step.
  // The band's path off the straight chord is kept too (the corner's curve, `bows`).
  const bows = corners.slice(1).map(() => null);
  const stone = (from, to) => {
    const G = (x, y) => Math.abs(I(x, y + 1.5) - I(x, y - 1.5));
    const offs = []; // per line: [s, offset off the chord] along its band
    settle(to, ys[from].map((yP) => {
      const xP = edgeX(from, yP), dir = Math.sign(edgeX(to, yP) - xP);
      const steps = Math.max(2, Math.floor(Math.abs(edgeX(to, yP) - xP) / 2));
      let snap = 0, sv = -1;
      for (let o = -3; o <= 3; o += 0.5) { let v = 0; for (let j = 1; j <= 3; j++) v += G(xP + dir * 2 * j, yP + o); if (v > sv) { sv = v; snap = o; } }
      let cost = new Map([[0, 0]]);
      const back = [];
      for (let i = 1; i <= steps; i++) {
        const x = xP + dir * 2 * i, next = new Map(), bk = new Map();
        for (const [o, c] of cost) for (const d of [-1.5, -1, -0.5, 0, 0.5, 1, 1.5]) {
          const n = o + d;
          if (Math.abs(n) > 24 * (i / steps) + 4) continue;
          const v = c + G(x, yP + snap + n) - 2.5 * Math.abs(d);
          if (!next.has(n) || v > next.get(n)) { next.set(n, v); bk.set(n, o); }
        }
        cost = next;
        back.push(bk);
      }
      let o = [...cost.entries()].sort((p, q) => q[1] - p[1])[0][0];
      const path = [o];
      for (let i = back.length - 1; i > 0; i--) { o = back[i].get(o); path.unshift(o); }
      const end = path.at(-1);
      // The path's offset off the chord at s (0 = left edge … 1 = right edge).
      offs.push(path.map((p, i) => { const f = (i + 1) / path.length; return [dir > 0 ? f : 1 - f, p - end * f]; }));
      return yP + end;
    }));
    // A chevron: offsets as a tent peaking at a crease shared by all floors, its height a
    // quadratic in the floor (least squares), kept at the top, middle and bottom slab.
    const tent = (s, c) => (s < c ? s / c : (1 - s) / (1 - c));
    let best = null;
    for (let c = 0.08; c <= 0.92; c += 0.01) {
      let err = 0;
      const hs = offs.map((pts) => {
        const h = pts.reduce((s, [u, o]) => s + o * tent(u, c), 0) / pts.reduce((s, [u]) => s + tent(u, c) ** 2, 0);
        err += pts.reduce((s, [u, o]) => s + (o - h * tent(u, c)) ** 2, 0);
        return h;
      });
      if (!best || err < best.err) best = { err, c, hs };
    }
    const X = best.hs.map((_, k) => [1, k / N, (k / N) ** 2]);
    const m = [0, 1, 2].map((a) => [0, 1, 2].map((b) => X.reduce((s, r) => s + r[a] * r[b], 0)));
    const v = [0, 1, 2].map((a) => X.reduce((s, r, i) => s + r[a] * best.hs[i], 0));
    const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
    const d = det(m), p = [0, 1, 2].map((col) => det(m.map((r, i) => r.map((x, j) => (j === col ? v[i] : x)))) / d);
    bows[Math.min(from, to)] = [+best.c.toFixed(2), ...[0, 0.5, 1].map((u) => +(p[0] + p[1] * u + p[2] * u * u).toFixed(1))];
  };

  // A face seen edge-on: the far edge as measured by hand, spaced like the near one.
  const handFar = (from, to) => {
    const [t0, b0] = [corners[from][1], corners[from][2]], [t1, b1] = [corners[to][1], corners[to][2]];
    settle(to, ys[from].map((y) => t1 + ((y - t0) / (b0 - t0)) * (b1 - t1)));
  };

  const step = (from, to) => {
    const face = Math.min(from, to);
    if (width(from, to) < 4) ys[to] = ys[from];
    else if (STONE.has(face) && width(from, to) >= NARROW_STONE) stone(from, to);
    else if (width(from, to) < NARROW) handFar(from, to);
    else glass(from, to);
  };
  for (let e = a; e > 0; e--) step(e, e - 1);
  for (let e = a; e < corners.length - 1; e++) step(e, e + 1);
  return { lines: corners.map((_, e) => [ys[e][0], ys[e][N / 2], ys[e][N]].map((v) => +v.toFixed(1))), bows };
}

const frames = await stills();
const out = {};
for (const [frame, corners] of RAW_KEYS) {
  if (!frames.has(frame)) throw new Error(`No still for frame ${frame}`);
  out[frame] = await measure(frames.get(frame), frame, corners);
  console.log(frame, JSON.stringify(out[frame]));
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`✔ ${path.relative(process.cwd(), OUT)}`);
