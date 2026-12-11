#!/usr/bin/env node
/**
 * Maserati Island: the buildings' 360° views, from the team's drone orbits
 * (Downloads): "rotating-building.mp4" (reference 1, a tall oval tower) and
 * "rotating-building-2.mp4" (reference 2, a boxy office tower, for comparing).
 *
 *   node scripts/pocs/maserati-island/build.mjs [1|2]
 *
 * Re-encodes each for dragging (scrub.mjs: a key frame every 3 frames, no
 * ffmpeg) to videos/<name>.mp4 and saves its first frame as the scene image.
 * The towers' floors and outlines, measured on their frames, are in
 * tower.mjs / tower-2.mjs; the spec places the units with them
 * (lib/orbit.mjs). Re-measure if a video changes.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { makeScrubbable } from "./scrub.mjs";
import { SIZE } from "./tower.mjs";
import { SIZE_2 } from "./tower-2.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const OUT = path.join(ROOT, "public/projects/maserati-island");
const DOWNLOADS = path.join(os.homedir(), "Downloads");
const VIDEOS = {
  1: { input: "rotating-building.mp4", out: "videos/rotating-building.mp4", poster: "buildings/tower.webp", size: SIZE },
  2: { input: "rotating-building-2.mp4", out: "videos/rotating-building-2.mp4", poster: "buildings/tower-2.webp", size: SIZE_2 },
};

for (const [key, v] of Object.entries(VIDEOS)) {
  if (process.argv[2] && process.argv[2] !== key) continue;
  const input = path.join(DOWNLOADS, v.input);
  if (!fs.existsSync(input)) throw new Error(`Video not found: ${input}`);
  const out = path.join(OUT, v.out);
  const r = await makeScrubbable({ input, out, size: v.size, stillEvery: 1e9 });
  fs.mkdirSync(path.dirname(path.join(OUT, v.poster)), { recursive: true });
  await sharp(r.stills.get(0)).webp({ quality: 86 }).toFile(path.join(OUT, v.poster));
  console.log(`✔ ${v.out}: ${r.frames} frames at ${r.fps} fps, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB; poster ${v.poster}`);
}
