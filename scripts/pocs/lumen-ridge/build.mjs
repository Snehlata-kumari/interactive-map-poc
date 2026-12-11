#!/usr/bin/env node
/**
 * Builds the Lumen Ridge POC (a fictional project on free stock imagery):
 *
 *   node scripts/pocs/lumen-ridge/build.mjs
 *
 * Downloads any missing stock file listed in sources.mjs into
 * .cache/lumen-ridge/ (git-ignored), then writes public/projects/lumen-ridge/
 * (videos git-ignored), data/pocs/lumen-ridge/project.json and
 * docs/pocs/lumen-ridge/CREDITS.md, replacing them. All names, units and
 * prices are made up; each tower's floor plan is a real 1910s New York plate
 * (plans.mjs, public domain) with its apartments traced by trace.mjs. Each tower has
 * two façade views (views.mjs): an unedited fixed-camera stock clip with the
 * units traced on it, its first frame (grabbed by poster.mjs in headless
 * Google Chrome) as the still.
 *
 * Coordinates below are pixels of the 12000×9000 district photo, measured on it.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { rng, weighted, STATUS, r2, pad } from "../lib.mjs";
import { PLANS } from "./plans.mjs";
import { grabFrames } from "./poster.mjs";
import { SOURCES, fileOf } from "./sources.mjs";
import { traceUnits } from "./trace.mjs";
import { VIEWS, quadMap } from "./views.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const SLUG = "lumen-ridge", BASE = `/projects/${SLUG}`;
const CACHE = path.join(ROOT, ".cache", SLUG);
const OUT = path.join(ROOT, "public", "projects", SLUG);
const src = (key) => (SOURCES[key].local ? path.join(import.meta.dirname, SOURCES[key].local) : path.join(CACHE, fileOf(key)));
const out = (...p) => { const f = path.join(OUT, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
sharp.cache(false);

// ── Downloads ────────────────────────────────────────────────────────────────
fs.mkdirSync(CACHE, { recursive: true });
// Each file's URL is kept beside it (<file>.url): a source pointed elsewhere is fetched again.
for (const key of Object.keys(SOURCES)) {
  if (SOURCES[key].local) continue;
  const { url } = SOURCES[key], stamp = `${src(key)}.url`;
  if (fs.existsSync(src(key)) && (!fs.existsSync(stamp) || fs.readFileSync(stamp, "utf8") === url)) {
    if (!fs.existsSync(stamp)) fs.writeFileSync(stamp, url);
    continue;
  }
  console.log(`↓ ${key}`);
  // Wikimedia asks for a descriptive client name (and rate-limits generic ones).
  const res = await fetch(url, { headers: { "User-Agent": /wikimedia\.org/.test(url) ? "lumen-ridge-poc-build/1.0 (node fetch)" : "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`${key}: HTTP ${res.status} for ${url}`);
  fs.writeFileSync(src(key), Buffer.from(await res.arrayBuffer()));
  fs.writeFileSync(stamp, url);
}

// ── The project, as measured on the photos ──────────────────────────────────
/** District view: crop of the photo (towers + foreground), and a rooftop sign to paint over with sky. */
const DIST = { left: 1000, top: 3900, width: 10400, height: 4600 }, DIST_W = 8000;
const SIGN = { left: 2100, top: 5350, width: 720, height: 95 };

const tall = (dx) => ({
  floors: 34, plan: "clearfield", rate: 4300,
  outline: [[7735, 4300], [7900, 4208], [8440, 4208], [8580, 4300], [8580, 5468], [8690, 5468], [8690, 6860], [7726, 6860]].map(([x, y]) => [x + dx, y])
});
const BUILDINGS = [
  { id: "tower-a", name: "Tower A", floors: 21, plan: "manchester", rate: 3600,
    outline: [[4270, 5225], [4925, 5225], [4925, 6900], [4270, 6900]] },
  { id: "tower-b", name: "Tower B", floors: 13, plan: "onondaga", rate: 3700,
    outline: [[5450, 5100], [6222, 5100], [6222, 6900], [5450, 6900]] },
  { id: "tower-c", name: "Tower C", floors: 16, plan: "forrest", rate: 3900,
    outline: [[6375, 5000], [7132, 5000], [7132, 6900], [6375, 6900]] },
  { id: "tower-d", name: "Tower D", ...tall(0) },
  { id: "tower-e", name: "Tower E", ...tall(1435), rate: 4400 },
];
const PHASE_2 = [
  { id: "phase-2-west", points: [[2058, 5433], [2925, 5433], [2925, 6950], [2058, 6950]] },
  { id: "phase-2-east", points: [[2933, 5325], [3833, 5325], [3833, 6950], [2933, 6950]] },
];
const DISTRICT_PINS = [
  ["clubhouse", "Clubhouse & Pool", 4620, 6840], ["park", "Ridge Park", 6000, 7650], ["sports", "Sports Hall", 3300, 8180],
  ["school", "Ridge Primary School", 8850, 7330], ["clinic", "Medical Centre", 11000, 7480], ["retail", "Retail Arcade", 10300, 6850],
];
/** City view: the team's aerial city photo (1600×901), shown at CITY_SCALE×.
 *  The waterfront towers A–C are outlined on it (D and E left off on purpose; the next step is a waterfront
 *  view) and open their façade views, as ICTReD's marina district does; plus
 *  pins; all in its px. */
const CITY_SCALE = 2;
const CITY_TOWERS = {
  "tower-a": [[492, 288], [510, 286], [530, 292], [545, 305], [553, 320], [560, 335], [568, 353], [573, 373], [583, 390], [587, 400], [590, 420], [595, 445], [598, 470], [602, 487], [605, 493], [617, 503], [622, 515], [622, 522], [613, 533], [597, 540], [583, 547], [572, 553], [573, 570], [568, 578], [553, 580], [540, 577], [534, 567], [532, 553], [531, 537], [530, 522], [535, 515], [529, 500], [522, 480], [515, 460], [506, 430], [507, 420], [502, 400], [497, 380], [495, 360], [492, 335], [502, 330], [500, 322], [493, 295]],
  "tower-b": [[1100, 535], [1104, 523], [1118, 520], [1125, 528], [1129, 543], [1125, 560], [1120, 577], [1115, 597], [1112, 603], [1082, 603], [1079, 598], [1080, 590], [1085, 573], [1092, 557]],
  "tower-c": [[1200, 545], [1205, 541], [1217, 541], [1225, 549], [1227, 553], [1214, 562], [1210, 568], [1205, 585], [1197, 605], [1188, 625], [1183, 637], [1165, 638], [1163, 630], [1167, 618], [1173, 598], [1182, 578], [1192, 560], [1200, 550]],
};
/** Night View (its own scene, a sibling of "city"): the team's night photo
 *  (800×600), framed differently, so the same towers are traced again in its
 *  px. Tower E stands at its right edge, only partly in frame. */
const NIGHT_TOWERS = {
  "tower-a": [[180, 58], [190, 50], [200, 55], [210, 65], [220, 80], [228, 100], [233, 125], [240, 160], [248, 200], [255, 240], [262, 260], [268, 280], [268, 300], [255, 315], [240, 325], [222, 335], [205, 345], [192, 338], [185, 315], [183, 290], [182, 265], [178, 230], [174, 190], [173, 150], [174, 115], [177, 90]],
  "tower-b": [[668, 253], [680, 250], [691, 254], [688, 275], [680, 310], [672, 340], [668, 352], [652, 358], [645, 352], [650, 320], [658, 290], [664, 265]],
  "tower-c": [[718, 253], [745, 255], [768, 262], [762, 285], [752, 320], [742, 350], [735, 375], [715, 378], [695, 372], [700, 340], [708, 300], [713, 275]],
  "tower-d": [[766, 322], [782, 316], [797, 322], [793, 345], [786, 375], [777, 405], [768, 435], [758, 458], [742, 465], [732, 458], [737, 435], [745, 405], [752, 375], [760, 345]],
  "tower-e": [[773, 478], [790, 470], [800, 472], [800, 525], [792, 528], [782, 512], [774, 495]],
};
/** Day View 2 (its own scene, a sibling of "city", to compare with it): the
 *  team's second daytime photo of the same skyline (Unsplash, 2779×1853 after
 *  halving), straight down from higher up, so the towers are traced again in its px
 *  (A–C only, as on Day View). */
const CITY_2_TOWERS = {
  "tower-a": [[298, 463], [374, 441], [440, 458], [488, 506], [502, 563], [526, 639], [554, 705], [583, 801], [630, 915], [659, 943], [673, 991], [669, 1029], [630, 1076], [564, 1095], [554, 1181], [535, 1219], [478, 1228], [440, 1209], [426, 1143], [431, 1057], [417, 1038], [393, 991], [355, 877], [331, 791], [322, 724], [312, 667], [307, 610], [303, 572], [298, 515]],
  "tower-b": [[2078, 1086], [2116, 1091], [2154, 1108], [2159, 1133], [2146, 1163], [2137, 1205], [2125, 1248], [2112, 1290], [2095, 1324], [2052, 1346], [2027, 1346], [2006, 1324], [2014, 1265], [2035, 1205], [2061, 1154], [2074, 1112]],
  "tower-c": [[2214, 1222], [2256, 1218], [2303, 1244], [2307, 1269], [2290, 1316], [2273, 1367], [2248, 1418], [2222, 1443], [2188, 1448], [2154, 1443], [2125, 1422], [2142, 1367], [2171, 1307], [2197, 1256]],
};
/** Region map between the world and the city: the team's road map of Abu Dhabi
 *  (670×458) at REGION_SCALE×, alone on the canvas so it fills the screen edge to
 *  edge (cover: a wide screen crops a little top and bottom); a pin on the map's own
 *  "A" pin (its tip, in map px) opens the city view (Palm Jumeirah). */
const REGION_SCALE = 3;
const PALM = [197, 205];
/** Signs to cover: [x, y, w, h], each patched with the image just above it. */
const CITY_SIGNS = [];
const CITY_PINS = [
  ["shopping", "City Mall", 300, 610], ["leisure", "Fountain Lake", 800, 770], ["leisure", "Lakeside Park", 1170, 730],
  ["shopping", "Old Town Souk", 760, 540], ["schools", "Downtown School", 900, 420], ["health", "City Clinic", 1250, 470],
  ["transport", "Metro", 80, 470],
];
const TYPES = {
  studio: ["Studio", "#8ecae6", 0], "1br": ["1 Bedroom", "#e0457b", 1], "2br": ["2 Bedroom", "#52b788", 2],
  "3br": ["3 Bedroom", "#f4a261", 3], penthouse: ["Penthouse", "#9d4edd", 3],
};
/** Ambient sound per view (as ICTReD does), alternating the two tracks. */
const SOUNDS = { "a-birds": "birds", "a-park": "park" };
/** 360° rooms in walk-through order; a unit gets those its bedrooms allow and the VR opens in the living room (as ICTReD's).
 *  Rooms are connected as on ICTReD: `doors` = [room, yaw°, …fallback rooms] measured on each photo (a doorway to a room
 *  the unit lacks leads to the first fallback it has); `yaw` = the direction it opens facing. */
const VR = [
  ["vr-entrance", "Entrance", 0, -150, [["vr-kitchen", -165], ["vr-living", -115], ["vr-master", 118, "vr-bathroom"], ["vr-bedroom", 143, "vr-bathroom"]]],
  ["vr-kitchen", "Kitchen", 0, 165, [["vr-entrance", -95], ["vr-terrace", -45], ["vr-living", 150]]],
  ["vr-living", "Living & Dining Room", 0, 20, [["vr-entrance", -128], ["vr-terrace", 2], ["vr-kitchen", 165]]],
  ["vr-master", "Master Bedroom", 1, 60, [["vr-entrance", -172], ["vr-terrace", 40], ["vr-bathroom", 172]]],
  ["vr-bedroom", "Bedroom", 2, 60, [["vr-entrance", -145], ["vr-bathroom", 150]]],
  ["vr-bathroom", "Bathroom", 0, -10, [["vr-entrance", 105]]],
  ["vr-terrace", "Balcony", 0, 0, [["vr-living", -150], ["vr-kitchen", 55], ["vr-master", 140, "vr-living"]]],
];
const START_ROOM = "vr-living";

// ── Helpers ─────────────────────────────────────────────────────────────────
const pctIn = (box) => ([x, y]) => [r2(((x - box.left) / box.width) * 100), r2(((y - box.top) / box.height) * 100)];
const money = (v) => `$${v.toLocaleString("en-US")}`;
const webp = (input, file, opts = {}) => sharp(input, { limitInputPixels: false }).webp({ quality: 80, ...opts }).toFile(out(file));

fs.rmSync(OUT, { recursive: true, force: true });

// District photo with the rooftop sign painted over (sky row above it, stretched down).
const sky = await sharp(src("district")).extract({ left: SIGN.left, top: SIGN.top - 6, width: SIGN.width, height: 2 }).resize(SIGN.width, SIGN.height, { kernel: "nearest" }).blur(2).toBuffer();
const district = await sharp(src("district"), { limitInputPixels: false }).composite([{ input: sky, left: SIGN.left, top: SIGN.top }]).png().toBuffer();

console.log("• district + city");
await webp(await sharp(district, { limitInputPixels: false }).extract(DIST).resize(DIST_W).toBuffer(), "masterplan/district.webp");
const cityMeta = await sharp(src("city")).metadata();
const citySize = [cityMeta.width * CITY_SCALE, cityMeta.height * CITY_SCALE];
{
  const patches = await Promise.all(CITY_SIGNS.map(async ([x, y, w, h]) => ({
    input: await sharp(src("city")).extract({ left: x, top: y - h, width: w, height: h }).blur(0.6).toBuffer(), left: x, top: y,
  })));
  const clean = await sharp(src("city")).composite(patches).png().toBuffer();
  await sharp(clean).resize(citySize[0], citySize[1], { kernel: "lanczos3" }).sharpen({ sigma: 0.8 }).webp({ quality: 90 }).toFile(out("location/city-aerial.webp"));
}
const nightMeta = await sharp(src("city-night")).metadata();
const nightSize = [nightMeta.width * CITY_SCALE, nightMeta.height * CITY_SCALE];
await sharp(src("city-night")).resize(nightSize[0], nightSize[1], { kernel: "lanczos3" }).sharpen({ sigma: 0.8 }).webp({ quality: 90 }).toFile(out("location/city-night.webp"));
const regionMeta = await sharp(src("abu-dhabi")).metadata();
const regionMap = [regionMeta.width * REGION_SCALE, regionMeta.height * REGION_SCALE];
const regionSize = regionMap;
await sharp(src("abu-dhabi")).resize(regionMap[0], regionMap[1], { kernel: "lanczos3" }).sharpen({ sigma: 0.8 }).webp({ quality: 90 }).toFile(out("location/abu-dhabi-full.webp"));
const city2Meta = await sharp(src("city-2")).metadata(); // already large: shown as is
const city2Size = [city2Meta.width, city2Meta.height];
fs.copyFileSync(src("city-2"), out("location/city-2.webp"));

// ── Scenes ──────────────────────────────────────────────────────────────────
const distPct = pctIn(DIST);
const categories = {
  type: { label: "Type", options: Object.entries(TYPES).map(([value, [label, color]]) => ({ value, label, color })) },
  status: STATUS,
};
const filters = { categories: ["type", "status"], ranges: ["area", "price"] };
const facadeFilters = { ...filters, categories: ["status", "type"] }; // the colour category first
const buildingScenes = [];
let unitCount = 0;
const facadeVideos = [];

/** A clip's first frame → `file` (webp); returns its size. Frames are cached as PNG. */
async function posterOf(clip, file) {
  const png = path.join(CACHE, "posters", `${clip}.png`);
  if (!fs.existsSync(png)) {
    fs.mkdirSync(path.dirname(png), { recursive: true });
    await grabFrames([{ video: src(clip), out: png }]);
  }
  const { width, height } = await sharp(png).metadata();
  await sharp(png).webp({ quality: 82 }).toFile(out(file));
  return [width, height];
}

console.log("• towers");
for (const b of BUILDINGS) {
  const letter = b.name.slice(-1);
  const rand = rng(b.id);

  // Floor plan: the tower's real plate, the same on every floor.
  const plan = await scanPlan(b.plan);

  // Units: one per traced apartment; type from its bedrooms, top two floors' 3+-bed units are penthouses.
  const unitsOf = (floor) => Object.entries(plan.units).map(([n, u]) => {
    const type = u.type === "3br" && floor > b.floors - 2 ? "penthouse" : u.type;
    const id = `${letter}-${floor}${pad(Number(n))}`;
    const area = r2(u.area + u.balcony);
    const price = Math.round((area * b.rate * (1 + 0.012 * floor) * (u.side === "front" ? 1.08 : 1) * (type === "penthouse" ? 1.25 : 1)) / 1000) * 1000;
    const status = weighted(rand, floor > b.floors - 4 ? { available: 45, reserved: 20, sold: 35 } : { available: 60, reserved: 15, sold: 25 });
    return { n: Number(n), id, type, status, area, interior: u.area, balcony: u.balcony, price, side: u.side, points: u.points, beds: u.beds, layout: `${plan.name}, apt. ${u.plate}` };
  });

  const floorScenes = [];
  for (let floor = 1; floor <= b.floors; floor++) {
    const units = unitsOf(floor);
    unitCount += units.length;
    const scene = `${b.id}-f${floor}`;
    floorScenes.push({
      id: scene, parent: b.id, title: `Floor ${floor}`, floor,
      image: plan.image, size: plan.size, fit: "contain", hotspotStyle: "fill",
      colorBy: "type", filters, showLabels: true, explore: "Explore Plan",
      hotspots: units.map((u) => unitHotspot(u, floor)),
    });
  }

  // Façade views: units traced on each clip's first frame (views.mjs).
  const views = VIEWS[b.id].map((v, i) => ({ ...v, id: i ? `${b.id}-v${i + 1}` : b.id, label: v.label ?? `View ${i + 1}` }));
  const angles = views.map((v) => ({ label: v.label, scene: v.id }));
  for (const [i, v] of views.entries()) {
    const [w, h] = await posterOf(v.clip, `buildings/${v.id}.webp`);
    // Units are traced in the clip's own px; a flipped view shows it mirrored.
    const pct = ([x, y]) => [r2(((v.flip ? w - x : x) / w) * 100), r2((y / h) * 100)];
    const hotspots = v.blocks.flatMap((blk) => {
      const at = blk.q && quadMap(blk.q);
      return Array.from({ length: blk.rows }, (_, r) => blk.top - r).filter((floor) => floor >= 1 && floor <= b.floors).flatMap((floor) => {
        const r = blk.top - floor;
        return unitsOf(floor).filter((u) => u.side === (blk.side ?? "front")).slice(0, blk.cols).map((u, c) => ({
          id: u.id, label: `Unit ${u.id}`, link: `${b.id}-f${floor}`,
          categories: { type: u.type, status: u.status }, values: { area: u.area, price: u.price },
          points: blk.shape
            ? blk.shape(floor, c).map(pct)
            : [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(([cu, rv]) => pct(at(cu / blk.cols, rv / blk.rows))),
        }));
      });
    });
    buildingScenes.push({
      id: v.id, parent: "city", title: b.name, image: `${BASE}/buildings/${v.id}.webp`, size: [w, h],
      video: `${BASE}/videos/${v.id}.mp4`, audio: `${BASE}/sounds/${Object.values(SOUNDS)[i % 2]}.mp3`,
      angles, hotspotStyle: "fill", colorBy: "status", filters: facadeFilters, hotspots, // a façade shows availability; floor plans show types
      ...(v.focus && { focus: v.flip ? [100 - v.focus[0], v.focus[1]] : v.focus }), ...(v.flip && { flip: true }),
    });
    facadeVideos.push([v.clip, `videos/${v.id}.mp4`]);
  }
  buildingScenes.push(...floorScenes);
}

/** A plan's floor image (cropped from the scan, shared by towers on the same
 *  plan) and its apartments, traced once: { [n]: { type, beds, side, plate, area, balcony, points } }. */
async function scanPlan(key) {
  const scans = (scanPlan.done ??= {}); // called from the tower loop above: no module-level const yet
  if (scans[key]) return scans[key];
  const p = PLANS[key], W = 3600;
  const crop = await sharp(src(p.source), { limitInputPixels: false }).extract(p.crop).png().toBuffer();
  await sharp(crop).resize(W).webp({ quality: 85 }).toFile(out(`floors/${key}.webp`));
  const traced = await traceUnits(crop, Object.fromEntries(p.units.map((u, i) => [i + 1, u.at])), { wall: 5, grow: 3 });
  const m2 = (p.width * ((p.width * p.crop.height) / p.crop.width)) / 10000; // m² per %²
  const units = Object.fromEntries(p.units.map((u, i) => {
    const points = traced[i + 1];
    const area = Math.round(polygonArea(points) * m2 * 10) / 10;
    return [i + 1, { type: u.beds >= 3 ? "3br" : u.beds === 2 ? "2br" : u.beds === 1 ? "1br" : "studio", beds: u.beds, side: u.side, plate: u.plate, area, balcony: 0, points }];
  }));
  return (scans[key] = { image: `${BASE}/floors/${key}.webp`, size: [W, Math.round((W * p.crop.height) / p.crop.width)], units, name: p.name });
}
function polygonArea(pts) {
  return Math.abs(pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y; }, 0)) / 2;
}

/** A unit's VR: the rooms its bedrooms allow, each linked to the others through its doorways. */
function tourOf(bedrooms) {
  const rooms = VR.filter(([, , beds]) => bedrooms >= beds);
  const label = Object.fromEntries(rooms.map(([key, room]) => [key, `Enter VR · ${room}`]));
  return rooms.map(([key, , , yaw, doors]) => {
    const links = doors.flatMap(([to, at, ...fallback]) => {
      const go = [to, ...fallback].find((k) => label[k]);
      return go ? [{ to: label[go], yaw: at }] : [];
    }).filter((l, i, all) => all.findIndex((o) => o.to === l.to) === i); // one ring per room
    return { type: "tour", src: `${BASE}/tours/${key.slice(3)}.webp`, label: label[key], yaw, links, ...(key === START_ROOM && { start: true }) };
  });
}

function unitHotspot(u, floor) {
  const [typeLabel] = TYPES[u.type];
  const bedrooms = u.beds;
  return {
    id: u.id, label: u.id.split("-")[1], points: u.points,
    categories: { type: u.type, status: u.status },
    values: { area: u.area, ...(u.balcony > 0 && { interior: u.interior, balcony: u.balcony }), price: u.price },
    info: {
      title: `Unit ${u.id}`,
      subtitle: typeLabel,
      rows: [
        { label: "Bedrooms", value: bedrooms ? String(bedrooms) : "Studio" },
        { label: "View", value: u.side === "front" ? "Valley" : "Park" },
        { label: "Floor", value: String(floor) },
        { label: "Layout", value: u.layout },
      ],
      media: tourOf(bedrooms),
    },
  };
}

// World map (first scene): NASA Blue Marble (equirectangular), cropped to 80°N–60°S.
console.log("• world map");
const WORLD = { north: 80, south: -60, width: 12000 };
const ABU_DHABI = [54.37, 24.45];
/** UAE border (lon, lat), simplified from Natural Earth: the clickable country. */
const UAE = [[56.28,25.63],[56.34,25.6],[56.37,25.53],[56.38,24.98],[56.33,24.97],[56.31,24.9],[56.1,24.73],[55.96,24.85],[55.98,24.89],[56.03,24.86],[55.98,24.97],[55.9,24.97],[55.8,24.89],[55.82,24.64],[55.76,24.56],[55.81,24.39],[55.76,24.23],[55.93,24.22],[56,24.08],[55.81,24.01],[55.65,24.03],[55.46,23.96],[55.53,23.87],[55.54,23.77],[55.23,23.12],[55.19,22.7],[55.12,22.62],[52.56,22.94],[51.58,24.1],[51.59,24.38],[51.63,24.23],[51.67,24.28],[51.7,24.22],[51.76,24.29],[51.78,24.26],[51.81,24],[51.93,23.96],[52.34,24.01],[52.6,24.21],[52.68,24.14],[53.01,24.17],[53.15,24.12],[53.17,24.17],[53.25,24.1],[53.45,24.12],[53.59,24.05],[53.88,24.06],[54.43,24.29],[54.49,24.45],[54.57,24.45],[54.42,24.54],[54.49,24.57],[54.54,24.5],[54.58,24.51],[54.67,24.67],[54.64,24.75],[55.08,25.02],[55.28,25.26],[55.33,25.2],[55.3,25.28],[55.47,25.41],[55.55,25.58],[55.55,25.53],[55.63,25.54],[55.76,25.68],[55.96,25.82],[55.95,25.77],[56.08,26.06],[56.16,26.07],[56.18,26.01],[56.15,25.67],[56.21,25.62]];
{
  const m = await sharp(src("world"), { limitInputPixels: false }).metadata();
  const top = Math.round(((90 - WORLD.north) / 180) * m.height), height = Math.round(((WORLD.north - WORLD.south) / 180) * m.height);
  await sharp(src("world"), { limitInputPixels: false }).extract({ left: 0, top, width: m.width, height }).resize(WORLD.width).webp({ quality: 85 }).toFile(out("location/world.webp"));
}
const worldSize = [WORLD.width, Math.round((WORLD.width * (WORLD.north - WORLD.south)) / 360)];
const worldPct = ([lon, lat]) => [r2(((lon + 180) / 360) * 100), r2(((WORLD.north - lat) / (WORLD.north - WORLD.south)) * 100)];

const cityPct = pctIn({ left: 0, top: 0, width: cityMeta.width, height: cityMeta.height }); // photo px → %
const nightPct = pctIn({ left: 0, top: 0, width: nightMeta.width, height: nightMeta.height });
const regionPct = pctIn({ left: 0, top: 0, width: regionMeta.width, height: regionMeta.height }); // map px → %
const city2Pct = pctIn({ left: 0, top: 0, width: city2Meta.width, height: city2Meta.height });
const DAY_NIGHT = [{ label: "Day View", scene: "city" }, { label: "Day View 2", scene: "city-2" }, { label: "Night View", scene: "city-night" }];
const towerZones = (traced, pct) => BUILDINGS.filter((b) => traced[b.id]).map((b) => ({ id: b.id, label: b.name, link: b.id, points: traced[b.id].map(pct) }));
const scenes = [
  {
    id: "world", title: "World", image: `${BASE}/location/world.webp`, size: worldSize, hotspotStyle: "outline",
    hotspots: [{ id: "uae", label: "United Arab Emirates", link: "abu-dhabi", points: UAE.map(worldPct) }],
    markers: [{ id: "abu-dhabi", point: worldPct(ABU_DHABI), label: "Abu Dhabi", link: "abu-dhabi" }],
  },
  {
    id: "abu-dhabi", parent: "world", title: "Abu Dhabi", image: `${BASE}/location/abu-dhabi-full.webp`, size: regionSize,
    markers: [{ id: "palm-jumeirah", point: regionPct(PALM), label: "Palm Jumeirah", link: "city" }],
  },
  {
    id: "city", parent: "abu-dhabi", title: "The Palm", image: `${BASE}/location/city-aerial.webp`, size: citySize,
    hotspotStyle: "outline", hotspotColor: "#DB324D", showLabels: true, angles: DAY_NIGHT,
    hotspots: towerZones(CITY_TOWERS, cityPct),
    markers: [
      ...CITY_PINS.map(([category, label, x, y], i) => ({ id: `${category}-${i + 1}`, point: cityPct([x, y]), label, category })),
    ],
  },
  {
    id: "city-night", parent: "abu-dhabi", title: "The Palm", image: `${BASE}/location/city-night.webp`, size: nightSize,
    hotspotStyle: "outline", hotspotColor: "#DB324D", showLabels: true, angles: DAY_NIGHT,
    hotspots: towerZones(NIGHT_TOWERS, nightPct),
  },
  {
    id: "city-2", parent: "abu-dhabi", title: "The Palm", image: `${BASE}/location/city-2.webp`, size: city2Size,
    hotspotStyle: "outline", hotspotColor: "#DB324D", showLabels: true, angles: DAY_NIGHT,
    hotspots: towerZones(CITY_2_TOWERS, city2Pct),
  },
  {
    id: "district", parent: "city", title: "Lumen Ridge", image: `${BASE}/masterplan/district.webp`, size: [DIST_W, Math.round((DIST_W * DIST.height) / DIST.width)],
    hotspotStyle: "outline", showLabels: true,
    hotspots: [
      ...BUILDINGS.map((b) => ({ id: b.id, label: b.name, link: b.id, points: b.outline.map(distPct) })),
      ...PHASE_2.map((p) => ({
        id: p.id, label: "Phase 2", points: p.points.map(distPct),
        info: { title: "Phase 2", subtitle: "Coming soon", description: "Two more towers, launching next year. Register your interest with the sales team." },
      })),
    ],
    markers: DISTRICT_PINS.map(([id, label, x, y]) => ({ id, point: distPct([x, y]), label, category: "amenities" })),
  },
  ...buildingScenes,
];

const project = {
  name: "Lumen Ridge",
  rootScene: "world",
  theme: { brand: "#1d6f6b" },
  about: {
    developer: "Lumen Ridge Developments",
    location: "Abu Dhabi, United Arab Emirates",
    tagline: "Five towers above the valley",
    description: "A fictional project for this demo. The photos, films and 360° rooms are free stock (Pexels, Poly Haven); names, units, prices and floor plans are made up.",
    facts: [
      ...BUILDINGS.map((b) => ({ label: b.name, value: `${b.floors} floors` })),
      { label: "Residences", value: String(unitCount) },
      { label: "From", value: money(Math.min(...scenes.flatMap((s) => s.hotspots ?? []).map((h) => h.values?.price ?? Infinity))) },
    ],
    demo: true,
  },
  contact: { phone: "+000 0000 0000", email: "sales@example.com" },
  gallery: [
    ...["v-aerial", "v-towers", "v-balconies"].map((k) => ({ type: "video", src: `${BASE}/videos/${k.slice(2)}.mp4`, label: SOURCES[k].what.replace(/^Film: /, "") })),
    ...Object.keys(SOURCES).filter((k) => k.startsWith("g-")).map((k) => ({ type: "image", src: `${BASE}/gallery/${k.slice(2)}.webp`, label: SOURCES[k].what })),
  ],
  markerCategories: {
    shopping: { label: "Shopping", color: "#f4a261", compact: true },
    schools: { label: "Schools", color: "#5a67d8", compact: true },
    health: { label: "Health", color: "#e5484d", compact: true },
    leisure: { label: "Leisure", color: "#2f9e44", compact: true },
    transport: { label: "Transport", color: "#495057", compact: true },
    amenities: { label: "Amenities", color: "#1d6f6b", compact: true },
  },
  categories,
  values: {
    area: { label: "Total Area", unit: "sq m" },
    interior: { label: "Interior", unit: "sq m" },
    balcony: { label: "Balcony", unit: "sq m" },
    price: { label: "Price", prefix: "$" },
  },
  scenes,
};

console.log("• gallery, films, 360° rooms");
for (const k of Object.keys(SOURCES).filter((k) => k.startsWith("g-"))) await sharp(src(k)).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 78 }).toFile(out(`gallery/${k.slice(2)}.webp`));
for (const k of ["v-aerial", "v-towers", "v-balconies"]) fs.copyFileSync(src(k), out(`videos/${k.slice(2)}.mp4`));
for (const [k, name] of Object.entries(SOUNDS)) fs.copyFileSync(src(k), out(`sounds/${name}.mp3`));

// Façade videos: the stock clips as they are.
for (const [clip, file] of facadeVideos) fs.copyFileSync(src(clip), out(file));
for (const [k] of VR) await sharp(src(k)).resize(4096, 2048).webp({ quality: 80 }).toFile(out(`tours/${k.slice(3)}.webp`));

// Data + credits.
const dataFile = path.join(ROOT, "data", "pocs", SLUG, "project.json");
fs.mkdirSync(path.dirname(dataFile), { recursive: true });
fs.writeFileSync(dataFile, JSON.stringify(project, null, 1) + "\n");
const credits = path.join(ROOT, "docs", "pocs", SLUG, "CREDITS.md");
fs.mkdirSync(path.dirname(credits), { recursive: true });
fs.writeFileSync(credits, `# Lumen Ridge: image and video credits\n\nLumen Ridge is fictional. Every photo, film and 360° room is free stock; the floor plans are real public-domain plates of 1910s New York apartment houses, with their apartments traced by \`scripts/pocs/lumen-ridge/trace.mjs\`.\n\n| File | What | Source | Licence |\n|---|---|---|---|\n${Object.entries(SOURCES).map(([k, s]) => `| ${fileOf(k)} | ${s.what} | ${s.page} | ${s.licence} |`).join("\n")}\n`);
const n = (k) => project.scenes.reduce((a, s) => a + (s[k]?.length ?? 0), 0);
console.log(`✔ ${project.scenes.length} scenes, ${unitCount} units, ${n("hotspots")} hotspots, ${n("markers")} markers → data/pocs/${SLUG}/project.json`);
