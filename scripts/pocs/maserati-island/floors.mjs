#!/usr/bin/env node
/**
 * Mistral's floor-by-floor tours, on both its 360° views: one floor-plan
 * scene per floor (opened from the 360° view's units and its floor picker),
 * and for every apartment its unit plan, photos, videos, a furnished 3D model
 * and a walk-through VR tour.
 *
 *   node scripts/pocs/maserati-island/floors.mjs
 *
 * - "mistral" (Reference 1, the oval tower): floors 1–40, four plans by floor
 *   band (oval.mjs); its 360° units' slots are set to the plans' angles.
 * - "mistral-2" (Reference 2, the slab): floors 33–40, one typical floor (plan.mjs).
 * - Plans drawn by plan-svg.mjs → floors/<scene>…webp and plans/<scene>-…webp;
 *   unit outlines and areas come from the same geometry.
 * - 3D: models/<scene>-<type>.glb (model.mjs: walls from the plan, Poly Haven
 *   CC0 furniture).
 * - Photos, VR rooms: Pexels / Poly Haven files already in Lumen Ridge
 *   (public/projects/lumen-ridge, built by its build.mjs), copied over.
 * - Videos: Pexels clips (VIDEOS), downloaded at 720p.
 *
 * Patches data/pocs/maserati-island/project.json in place (re-runnable): the
 * floor scenes are replaced, and the 360° units get their floor `link`,
 * plan areas and media. Credits: docs/pocs/maserati-island/CREDITS.md.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { SLAB_FLOOR } from "./plan.mjs";
import { BANDS, ovalFloor } from "./oval.mjs";
import { floorSvg, unitSvg } from "./plan-svg.mjs";
import { FURNITURE, unitModel } from "./model.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const ROOT = path.resolve(import.meta.dirname, "../../..");
const PUB = path.join(ROOT, "public/projects/maserati-island");
const LUMEN = path.join(ROOT, "public/projects/lumen-ridge");
const JSON_FILE = path.join(ROOT, "data/pocs/maserati-island/project.json");
const url = (rel) => `/projects/maserati-island/${rel}`;
const out = (rel) => { const p = path.join(PUB, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); return p; };
const PLAN_W = 3600;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Each 360° view and its floors: [floor numbers, plan, file name of the plan]. */
const TOWERS = [
  { scene: "mistral-2", plans: [[range(33, 40), SLAB_FLOOR, "mistral-2"]] },
  { scene: "mistral", plans: BANDS.map((b) => [range(b[0], b[1]), ovalFloor(b), `mistral-${b[0]}-${b[1]}`]), slots: true },
];

/** Pexels clips (Pexels licence): [file, Pexels id, what]. */
export const VIDEOS = [
  ["walkthrough", 11630727, "Walk-through of a modern home"],
  ["living", 5824189, "Living room"],
  ["open-plan", 7578547, "Open-plan kitchen and living room"],
  ["kitchen", 3444432, "Kitchen"],
  ["bedroom", 7578550, "Bedroom and bathroom"],
];
/** Lumen Ridge photos (Pexels) copied as unit photos. */
const PHOTOS = { living: ["living-1", "living-2", "living-3"], kitchen: ["kitchen-1", "kitchen-2"], bedroom: ["bedroom-1", "bedroom-2", "bedroom-3"] };
/** VR rooms (Poly Haven CC0 panoramas, from Lumen Ridge): its measured doorways (yaw°) and opening direction. */
const VR = {
  entrance: ["Entrance", -150, [["kitchen", -165], ["living", -115], ["master", 118], ["bedroom", 143]]],
  kitchen: ["Kitchen", 165, [["entrance", -95], ["terrace", -45], ["living", 150]]],
  living: ["Living & Dining Room", 20, [["entrance", -128], ["terrace", 2], ["kitchen", 165]]],
  master: ["Master Bedroom", 60, [["entrance", -172], ["terrace", 40], ["bathroom", 172]]],
  bedroom: ["Bedroom", 60, [["entrance", -145], ["bathroom", 150]]],
  bathroom: ["Bathroom", -10, [["entrance", 105]]],
  terrace: ["Balcony", 0, [["living", -150], ["kitchen", 55], ["master", 140]]],
};
/** Rooms per type; the first is where the tour opens. */
const VR_ROOMS = {
  suite: ["master", "kitchen", "bathroom", "terrace"],
  "1br": ["living", "entrance", "kitchen", "master", "bathroom", "terrace"],
  "2br": ["living", "entrance", "kitchen", "master", "bedroom", "bathroom", "terrace"],
  "3br": ["living", "entrance", "kitchen", "master", "bedroom", "bathroom", "terrace"],
  "4br": ["living", "entrance", "kitchen", "master", "bedroom", "bathroom", "terrace"],
};
const NAMES = { suite: { master: "Studio" } };
const TYPE_SHORT = { suite: "Suite", "1br": "1BR", "2br": "2BR", "3br": "3BR", "4br": "4BR" };
/** Plan metres → percent of the floor image. */
const pct = (box) => ([x, y]) => [Math.round(((x - box.x) / box.w) * 10000) / 100, Math.round(((y - box.y) / box.h) * 10000) / 100];

async function download(file, id) {
  const to = out(`videos/tour-${file}.mp4`);
  if (fs.existsSync(to)) return;
  const r = await fetch(`https://www.pexels.com/download/video/${id}/?h=720&w=1280`, { headers: { "User-Agent": "Mozilla/5.0 (POC asset build)" } });
  if (!r.ok) throw new Error(`Pexels video ${id}: ${r.status}`);
  fs.writeFileSync(to, Buffer.from(await r.arrayBuffer()));
}

// ── Assets ──────────────────────────────────────────────────────────────────
console.log("• photos, VR rooms, videos");
for (const list of Object.values(PHOTOS)) for (const p of list) fs.copyFileSync(path.join(LUMEN, `gallery/${p}.webp`), out(`units/photos/${p}.webp`));
for (const room of Object.keys(VR)) fs.copyFileSync(path.join(LUMEN, `tours/${room}.webp`), out(`tours/vr-${room}.webp`));
for (const [file, id] of VIDEOS) await download(file, id);

for (const t of TOWERS) {
  console.log(`• ${t.scene}: plans, 3D models`);
  t.models = {};
  for (const [, floor, file] of t.plans) {
    // Named by content: a redrawn plan gets a new URL, so no browser shows an old one under the new outlines.
    const { data, info } = await sharp(Buffer.from(floorSvg(floor, PLAN_W))).webp({ quality: 88 }).toBuffer({ resolveWithObject: true });
    const name = `floors/${file}-${crypto.createHash("sha1").update(data).digest("hex").slice(0, 8)}.webp`;
    for (const old of fs.readdirSync(path.dirname(out(name)))) if (old.startsWith(`${file}-`) && /^[0-9a-f]{8}\.webp$/.test(old.slice(file.length + 1))) fs.rmSync(path.join(PUB, "floors", old));
    fs.writeFileSync(out(name), data);
    floor.image = url(name);
    floor.size = [info.width, info.height];
    for (const u of floor.units) {
      await sharp(Buffer.from(unitSvg(floor, u, 2000))).webp({ quality: 88 }).toFile(out(`plans/${file}-${u.id}.webp`));
      u.plan = url(`plans/${file}-${u.id}.webp`);
      // One model per apartment type (the first drawn).
      if (!t.models[u.type]) {
        fs.writeFileSync(out(`models/${t.scene}-${u.type}.glb`), await unitModel(u));
        t.models[u.type] = url(`models/${t.scene}-${u.type}.glb`);
      }
    }
  }
}

// ── Media per unit ──────────────────────────────────────────────────────────
function media(unit, floor, model) {
  const k = (floor + unit.n) % 3; // vary the photos from unit to unit
  const pick = (list) => list[k % list.length];
  const beds = unit.type !== "suite";
  const vrRooms = VR_ROOMS[unit.type];
  const label = (room) => `Enter VR · ${NAMES[unit.type]?.[room] ?? VR[room][0]}`;
  return [
    { type: "image", label: "Unit plan", src: unit.plan },
    { type: "image", label: "Photos · Living room", src: url(`units/photos/${pick(PHOTOS.living)}.webp`) },
    { type: "image", label: "Photos · Kitchen", src: url(`units/photos/${pick(PHOTOS.kitchen)}.webp`) },
    { type: "image", label: beds ? "Photos · Bedroom" : "Photos · Sleeping area", src: url(`units/photos/${pick(PHOTOS.bedroom)}.webp`) },
    { type: "video", label: "Videos · Walk-through", src: url("videos/tour-walkthrough.mp4") },
    { type: "video", label: "Videos · Living room", src: url(`videos/tour-${k ? "living" : "open-plan"}.mp4`) },
    { type: "video", label: "Videos · Kitchen", src: url("videos/tour-kitchen.mp4") },
    { type: "video", label: "Videos · Bedroom & bath", src: url("videos/tour-bedroom.mp4") },
    { type: "model", label: "3D model", src: model },
    ...vrRooms.map((room, i) => ({
      type: "tour", label: label(room), src: url(`tours/vr-${room}.webp`), yaw: VR[room][1], ...(i === 0 && { start: true }),
      links: VR[room][2].filter(([to]) => vrRooms.includes(to)).map(([to, yaw]) => ({ to: label(to), yaw })),
    })),
  ];
}

// ── project.json ────────────────────────────────────────────────────────────
const project = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
for (const t of TOWERS) {
  const orbit = project.scenes.find((s) => s.id === t.scene);
  if (!orbit) throw new Error(`No scene "${t.scene}"`);
  const floorId = (f) => `${t.scene}-f${f}`;
  const planOf = (f) => t.plans.find(([floors]) => floors.includes(f));
  const byId = new Map(orbit.hotspots.map((h) => [h.id, h]));
  for (const h of orbit.hotspots) {
    const f = h.values.floor, plan = planOf(f);
    const u = plan?.[1].units.find((x) => x.id === h.id.slice(-2));
    if (!u) continue;
    if (u.type !== h.categories.type) throw new Error(`${t.scene}/${h.id}: the plan has a ${u.type} there, the 360° view a ${h.categories.type}`);
    h.link = floorId(f);
    if (t.slots) h.slot = { ...h.slot, from: u.a0, to: u.a1 }; // the 360° view draws the units as wide as the plan
    h.values = { ...h.values, area: u.sqft };
    h.info = { ...h.info, subtitle: `${TYPE_SHORT[u.type]} | ${u.sqft.toLocaleString("en-US")} sq ft · Floor ${f}`, media: media(u, f, t.models[u.type]) };
  }
  const scenes = t.plans.flatMap(([floors, floor]) => floors.map((f) => ({
    id: floorId(f), parent: t.scene, title: `Floor ${f}`, floor: f,
    image: floor.image, size: floor.size, fit: "contain",
    hotspotStyle: "fill", colorBy: "type", showLabels: true, explore: "Explore Plan",
    filters: { categories: ["type", "status"], ranges: ["area", "price"], search: true },
    hotspots: floor.units.map((u) => {
      const rest = { ...byId.get(`mis-${f}${u.id}`) };
      delete rest.slot; // the plan has its own outline, and is where the 360° view's link leads
      delete rest.link;
      return { ...rest, label: `${f}${u.id}`, points: u.outline.map(pct(floor.box)) };
    }),
  })));
  project.scenes = [...project.scenes.filter((s) => !s.id.startsWith(`${t.scene}-f`)), ...scenes];
  console.log(`✔ ${t.scene}: ${scenes.length} floor scenes`);
}
fs.writeFileSync(JSON_FILE, JSON.stringify(project, null, 1) + "\n");

// ── Credits ─────────────────────────────────────────────────────────────────
const credits = [
  "# Maserati Island · Mistral floor tours: credits",
  "",
  "Built by `scripts/pocs/maserati-island/floors.mjs`. Floor and unit plans are original drawings (plan.mjs). Everything else is free to use:",
  "",
  "| Asset | Source | Licence |",
  "| --- | --- | --- |",
  ...VIDEOS.map(([file, id, what]) => `| videos/tour-${file}.mp4 (${what}) | https://www.pexels.com/video/${id}/ | Pexels licence |`),
  "| units/photos/*.webp | Pexels photos, as listed in docs/pocs/lumen-ridge/CREDITS.md (g-living-*, g-kitchen-*, g-bedroom-*) | Pexels licence |",
  "| tours/vr-*.webp | Poly Haven HDRIs, as listed in docs/pocs/lumen-ridge/CREDITS.md (vr-*) | CC0 |",
  ...Object.values(FURNITURE).map(([id, what]) => `| models/*.glb: ${what} | https://polyhaven.com/a/${id} | CC0 |`),
  "",
];
fs.writeFileSync(path.join(ROOT, "docs/pocs/maserati-island/CREDITS.md"), credits.join("\n"));
