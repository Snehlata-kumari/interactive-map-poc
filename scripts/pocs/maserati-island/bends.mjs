#!/usr/bin/env node
/**
 * Measures how the floors of the tower in rotating-building.mp4 curve on
 * screen (lib/orbit.mjs `bends`) and writes tower-bends.json, which tower.mjs
 * reads. Run it again whenever the video or the hand-measured keys change.
 *
 *   node scripts/pocs/maserati-island/bends.mjs [--stills <dir>]
 *
 * Every 30th frame of ~/Downloads/rotating-building.mp4 is decoded (scrub.mjs,
 * headless Chrome; or PNGs named f000.png, f030.png … from --stills). On each,
 * the bright slab edges are followed across the tower from its middle in
 * small steps, and each traced floor is fitted as bow × (√(1 − u²) − 1) +
 * tilt × u (u: −1 left edge … 1 right edge, percent of the frame). Those per
 * floor values become a profile down the tower (median near each tenth).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { frameAt } from "../../../lib/orbit.mjs";
import { makeScrubbable } from "./scrub.mjs";
import { KEYS_ONLY, SIZE } from "./tower.mjs";

const [W, H] = SIZE, EVERY = 30, HEIGHTS = 11;
const lerp = (a, b, t) => a + (b - a) * t;
const median = (v) => { const s = [...v].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

/** PNG stills by frame: from --stills, or decoded from the video. */
async function stills() {
  const i = process.argv.indexOf("--stills");
  if (i > 0) {
    const dir = process.argv[i + 1];
    return new Map(fs.readdirSync(dir).filter((f) => /^f\d+\.png$/.test(f)).map((f) => [+f.slice(1, -4), fs.readFileSync(path.join(dir, f))]));
  }
  const input = path.join(os.homedir(), "Downloads", "rotating-building.mp4");
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "bends-")), "scratch.mp4");
  return (await makeScrubbable({ input, out, size: SIZE, stillEvery: EVERY })).stills;
}

/** Per traced floor on one frame: [height 0–1, bow, tilt] (percent of the frame). */
async function floorsOn(png, frame) {
  const { data } = await sharp(png).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const at = frameAt(KEYS_ONLY, frame);
  const y0 = (at.y(0) * H) / 100, y1 = (at.y(1) * H) / 100;
  const g = (x, y) => data[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
  const xAt = (u, y) => {
    const [l, r] = at.edges(Math.min(1, Math.max(0, (y - y0) / (y1 - y0))));
    return (((l + r) / 2 + ((r - l) / 2) * u) * W) / 100;
  };
  // A slab edge is a thin bright line: brightness here minus the average round it.
  const lineness = (u, y) => {
    const x = xAt(u, y);
    let here = 0, near = 0, n = 0;
    for (let dx = -5; dx <= 5; dx++) here += g(x + dx, y);
    for (let dy = -18; dy <= 18; dy += 3) for (let dx = -5; dx <= 5; dx += 5) { near += g(x + dx, y + dy); n++; }
    return here / 11 - near / n;
  };
  const best = (u, y, r) => {
    let by = y, bv = -Infinity;
    for (let yy = y - r; yy <= y + r; yy++) { const v = lineness(u, yy); if (v > bv) { bv = v; by = yy; } }
    return [by, bv];
  };
  const floors = [];
  for (let h = 0.03; h < 0.98; h += 0.025) {
    const [yc, vc] = best(0, Math.round(lerp(y0, y1, h)), 14);
    if (vc < 6) continue;
    const rows = []; // [√(1−u²)−1, u, dy]
    for (const dir of [-1, 1]) {
      let y = yc, slope = 0, weak = 0;
      for (let i = 1; i <= 45; i++) { // u up to ±0.9 in steps of 0.02, following the line's slope
        const u = dir * i * 0.02, guess = y + slope;
        const [yy, v] = best(u, Math.round(guess), 3);
        if (v < 2) { if (++weak > 3) break; y = guess; continue; }
        weak = 0; slope = 0.7 * slope + 0.3 * (yy - y); y = yy;
        if (i % 5 === 0) rows.push([Math.sqrt(1 - u * u) - 1, u, ((y - yc) / H) * 100]);
      }
    }
    if (rows.length < 12) continue;
    let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
    for (const [p, q, d] of rows) { a11 += p * p; a12 += p * q; a22 += q * q; b1 += p * d; b2 += q * d; }
    const det = a11 * a22 - a12 * a12;
    const bow = (b1 * a22 - b2 * a12) / det, tilt = (a11 * b2 - a12 * b1) / det;
    const rms = Math.sqrt(rows.reduce((s, [p, q, d]) => s + (d - bow * p - tilt * q) ** 2, 0) / rows.length);
    if (rms < 0.35) floors.push([(yc - y0) / (y1 - y0), bow, tilt]);
  }
  return floors;
}

/** Per-floor values → [height, bow, tilt] at each tenth (median of the floors near it). */
function profileOf(floors) {
  const out = [];
  for (let k = 0; k < HEIGHTS; k++) {
    const h = k / (HEIGHTS - 1);
    let near = [];
    for (let r = 0.06; near.length < 2 && r <= 0.3; r += 0.04) near = floors.filter((f) => Math.abs(f[0] - h) <= r);
    if (near.length) out.push([+h.toFixed(2), +median(near.map((f) => f[1])).toFixed(2), +median(near.map((f) => f[2])).toFixed(2)]);
  }
  return out;
}

const bends = [];
for (const [frame, png] of [...(await stills())].sort((a, b) => a[0] - b[0])) {
  const floors = await floorsOn(png, frame);
  bends.push({ frame, at: profileOf(floors) });
  console.log(`frame ${frame}: ${floors.length} floors traced`);
}
const file = path.join(import.meta.dirname, "tower-bends.json");
fs.writeFileSync(file, JSON.stringify(bends) + "\n");
console.log(`✔ ${path.relative(process.cwd(), file)}: ${bends.length} frames`);
