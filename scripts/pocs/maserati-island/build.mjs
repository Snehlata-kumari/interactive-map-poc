#!/usr/bin/env node
/**
 * Maserati Island: the buildings' 360° views, from the team's drone orbits
 * (Downloads): "rotating-building.mp4" (reference 1, a tall oval tower) and
 * "corporate-tower.mp4" (reference 2, a boxy office tower, for comparing),
 * with its other views: "corporate-tower-drone.mp4" (a drone fly-past),
 * "corporate-tower-night.mp4" and "corporate-tower-night-view2.mp4".
 *
 *   node scripts/pocs/maserati-island/build.mjs [1|2]   (2 = reference 2 and its views)
 *
 * Re-encodes each for dragging (scrub.mjs: a key frame every 3 frames, no
 * ffmpeg) to videos/<name>.mp4 and saves its first frame as the scene image.
 * The towers' floors and outlines, measured on their frames, are in
 * tower.mjs / tower-3.mjs; the spec places the units with them
 * (lib/orbit.mjs). Re-measure if a video changes.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { makeScrubbable } from "./scrub.mjs";
import { SIZE } from "./tower.mjs";
import { SIZE_3 } from "./tower-3.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const OUT = path.join(ROOT, "public/projects/maserati-island");
const DOWNLOADS = path.join(os.homedir(), "Downloads");
const VIDEOS = {
  1: { input: "rotating-building.mp4", out: "videos/rotating-building.mp4", poster: "buildings/tower.webp", size: SIZE },
  2: { input: "corporate-tower.mp4", out: "videos/corporate-tower.mp4", poster: "buildings/corporate-tower.webp", size: SIZE_3 },
  "2-drone": { input: "corporate-tower-drone.mp4", out: "videos/corporate-tower-drone.mp4", poster: "buildings/corporate-tower-drone.webp", size: SIZE_3 },
  "2-night": { input: "corporate-tower-night.mp4", out: "videos/corporate-tower-night.mp4", poster: "buildings/corporate-tower-night.webp", size: SIZE_3 },
  "2-night-2": { input: "corporate-tower-night-view2.mp4", out: "videos/corporate-tower-night-2.mp4", poster: "buildings/corporate-tower-night-2.webp", size: SIZE_3 },
};

for (const [key, v] of Object.entries(VIDEOS)) {
  const only = process.argv[2];
  if (only && key !== only && !key.startsWith(`${only}-`)) continue;
  const input = path.join(DOWNLOADS, v.input);
  if (!fs.existsSync(input)) throw new Error(`Video not found: ${input}`);
  const out = path.join(OUT, v.out);
  const r = await makeScrubbable({ input, out, size: v.size, stillEvery: 1e9 });
  fs.mkdirSync(path.dirname(path.join(OUT, v.poster)), { recursive: true });
  await sharp(r.stills.get(0)).webp({ quality: 86 }).toFile(path.join(OUT, v.poster));
  console.log(`✔ ${v.out}: ${r.frames} frames at ${r.fps} fps, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB; poster ${v.poster}`);
}
