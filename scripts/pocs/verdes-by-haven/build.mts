/**
 * Builds Verdes by Haven's data/pocs/verdes-by-haven/project.json from what
 * the hand-built Dubai Explorer (components/dubai, /poc/dubai-explorer) already
 * has: its towers, floors, apartments, plans, photos and 360° rooms.
 *
 *   npm run verdes:build        # then: npm run reference:build
 *
 * Writes public/projects/verdes-by-haven/{views,floors,plans,icons}/: a crop of
 * each photo round its tower, every floor's plan (the four apartments' own
 * plans round the lift core) and a plan per type. Outlines and images come
 * from the same numbers, so they agree. Replaces project.json.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import ts from "typescript";
import { PLANS, type Plan, type Room } from "../../../components/dubai/apartment/plans.ts";
import { ROOM_INFO, SCENES, type SceneId } from "../../../components/dubai/apartment/rooms.ts";
import { floorUnits, UNITS_PER_FLOOR } from "../../../components/dubai/building/floors.ts";
import { floorBands, PHOTOS, SHOTS } from "../../../components/dubai/building/photos.ts";
import { BUILDINGS, MARINA_IMAGE, MARINA_SIZE, STATUS } from "../../../components/dubai/marina/buildings.ts";
import { lonLatToPercent } from "../../../components/dubai/uae-geo.ts";
import { MARINA_AREA, PALM_PLACES, WIDE_IMAGE, WIDE_SIZE } from "../../../components/dubai/wide-view/places.ts";
import { standardSource } from "../../../contract/units-api.ts";
import type { ContractHotspot, ContractMedia, ContractProject, ContractScene } from "../../../contract/index.ts";

type Point = [number, number];
const ROOT = path.resolve(import.meta.dirname, "../../..");
const BASE = "/projects/verdes-by-haven";
const OUT = path.join(ROOT, "public", BASE);
const round = (n: number) => Math.round(n * 100) / 100;
const DIRS = ["views", "floors", "plans"];
for (const dir of DIRS) fs.mkdirSync(path.join(OUT, dir, "generated"), { recursive: true });

// The plans' furniture is the page's own component, compiled for Node.
const cache = path.join(ROOT, ".cache/verdes-by-haven");
fs.mkdirSync(cache, { recursive: true });
const furniture = ts.transpileModule(fs.readFileSync(path.join(ROOT, "components/dubai/apartment/furniture.tsx"), "utf8"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
fs.writeFileSync(path.join(cache, "furniture.mjs"), furniture.outputText);
const { Furniture } = (await import(pathToFileURL(path.join(cache, "furniture.mjs")).href)) as { Furniture: (p: Pick<Room, "kind" | "rect">) => React.ReactNode };

// ── Plans ──

const TYPES: Record<string, { value: string; label: string; bedrooms: number; color: string }> = {
  Studio: { value: "studio", label: "Studio", bedrooms: 0, color: "#38bdf8" },
  "1 bedroom": { value: "1br", label: "1 Bedroom", bedrooms: 1, color: "#a78bfa" },
  "2 bedrooms": { value: "2br", label: "2 Bedroom", bedrooms: 2, color: "#34d399" },
  "3 bedrooms": { value: "3br", label: "3 Bedroom", bedrooms: 3, color: "#fbbf24" },
};
const WALL = "#23313a";
const text = (x: number, y: number, size: number, value: string, more = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="Arial, sans-serif" fill="${WALL}" ${more}>${value.replace("&", "&amp;")}</text>`;

/** An apartment drawn at (ox, oy); `flip` = its balcony at the bottom (the city side). */
function drawPlan(plan: Plan, ox: number, oy: number, flip = false, sizes = true) {
  const [W, H] = plan.size;
  return (
    plan.rooms
      .map(({ kind, name, rect: [rx, ry, w, h] }) => {
        const x = ox + rx, y = oy + (flip ? H - ry - h : ry);
        const ly = y + h * (kind === "dining" ? 0.14 : kind === "laundry" ? 0.75 : ["living", "studio", "master", "bedroom"].includes(kind) ? 0.3 : 0.5);
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ROOM_INFO[kind].fill}" stroke="${WALL}" stroke-width=".12"/>${renderToStaticMarkup(createElement(Furniture, { kind, rect: [x, y, w, h] }))}${text(x + w / 2, ly, w < 2.4 ? 0.26 : 0.34, name, 'font-weight="600"')}${sizes ? text(x + w / 2, ly + 0.36, 0.24, `${w.toFixed(1)} × ${h.toFixed(1)} m`, 'opacity=".7"') : ""}`;
      })
      .join("") + `<rect x="${ox}" y="${oy}" width="${W}" height="${H}" fill="none" stroke="${WALL}" stroke-width=".3"/>`
  );
}
const svg = (w: number, h: number, scale: number, body: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#fbfaf7"/>${body}</svg>`);

const jobs: (() => Promise<unknown>)[] = [];
const kept = new Set<string>();
/** An image named after what it's made from: a redrawn one never shows under
 *  old outlines, and one that's there already isn't made again. */
function image(dir: string, name: string, from: Buffer | string, make: () => ReturnType<typeof sharp>) {
  const src = `${BASE}/${dir}/generated/${name}-${createHash("sha256").update(from).digest("hex").slice(0, 8)}.webp`;
  const file = path.join(ROOT, "public", src);
  if (!kept.has(file) && !fs.existsSync(file))
    jobs.push(async () => {
      await make().webp({ quality: 80 }).toFile(`${file}.tmp`);
      fs.renameSync(`${file}.tmp`, file); // a stopped run leaves no half image
    });
  kept.add(file);
  return src;
}
const drawing = (dir: string, name: string, data: Buffer) => image(dir, name, data, () => sharp(data));

const planOf = Object.fromEntries(
  Object.entries(PLANS).map(([type, plan]) => {
    const [w, h] = [plan.size[0] + 2, plan.size[1] + 2.6];
    return [type, drawing("plans", TYPES[type].value, svg(w, h, 2400 / w, drawPlan(plan, 1, 1.4) + text(w / 2, 0.9, 0.36, "BALCONY & VIEW", 'letter-spacing=".05" opacity=".7"')))];
  }),
);

/** A floor: apartments 1–2 face the Marina (top), 3–4 the city, round the lift core. */
const FLOOR: [number, number] = [40, 28];
const [CORE, HALL] = [5, 2.2];
const boxes = (types: string[]) =>
  types.map((type, i) => {
    const [w, h] = PLANS[type].size, left = i % 2 === 0, top = i < 2;
    return { type, top, x: left ? FLOOR[0] / 2 - CORE / 2 - w : FLOOR[0] / 2 + CORE / 2, y: top ? FLOOR[1] / 2 - HALL / 2 - h : FLOOR[1] / 2 + HALL / 2, w, h };
  });
const floorImages = new Map<string, string>();
function floorImage(types: string[]) {
  const key = types.map((t) => TYPES[t].value).join("-");
  const known = floorImages.get(key);
  if (known) return known;
  const all = boxes(types), cx = FLOOR[0] / 2, cy = FLOOR[1] / 2;
  const x0 = Math.min(...all.map((b) => b.x)), x1 = Math.max(...all.map((b) => b.x + b.w));
  const lift = (x: number) => `<rect x="${x}" y="${cy - HALL / 2 - 2.6}" width="1.9" height="2" fill="#fff" stroke="${WALL}" stroke-width=".1"/><path d="M${x} ${cy - HALL / 2 - 2.6}l1.9 2m0-2l-1.9 2" stroke="#8d9aa3" stroke-width=".05"/>`;
  const stairs = Array.from({ length: 8 }, (_, i) => `<path d="M${cx - 1.6 + i * 0.45} ${cy + HALL / 2 + 0.6}v2" stroke="#8d9aa3" stroke-width=".06"/>`).join("");
  const body =
    `<rect x="${x0}" y="${cy - HALL / 2}" width="${x1 - x0}" height="${HALL}" fill="#eef1f3" stroke="${WALL}" stroke-width=".2"/>` +
    `<rect x="${cx - CORE / 2}" y="${cy - HALL / 2 - 3.2}" width="${CORE}" height="${HALL + 6.4}" fill="#eef1f3" stroke="${WALL}" stroke-width=".2"/>` +
    lift(cx - 2.1) + lift(cx + 0.2) + stairs + text(cx, cy + 0.15, 0.42, "LIFTS & STAIRS", 'letter-spacing=".06" opacity=".7"') +
    all.map((b) => drawPlan(PLANS[b.type], b.x, b.y, !b.top, false)).join("") +
    text(cx, 0.95, 0.6, "MARINA VIEW", 'letter-spacing=".25" opacity=".7"') + text(cx, FLOOR[1] - 0.5, 0.6, "CITY VIEW", 'letter-spacing=".25" opacity=".7"');
  const src = drawing("floors", key, svg(...FLOOR, 70, body));
  floorImages.set(key, src);
  return src;
}
const percent = (x: number, y: number, w: number, h: number): Point[] =>
  ([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as Point[]).map(([a, b]) => [round((a / FLOOR[0]) * 100), round((b / FLOOR[1]) * 100)]);

// ── Shared media, by type ──

const photosOf = (plan: Plan): ContractMedia[] => {
  const seen = new Set<string>();
  return plan.rooms.flatMap(({ kind, name }) => {
    const src = ROOM_INFO[kind].photo;
    if (!src || seen.has(src)) return [];
    seen.add(src);
    return [{ type: "image" as const, label: `Photos · ${name}`, src }];
  });
};
const tourOf = (plan: Plan): ContractMedia[] => {
  const kinds = new Set(plan.rooms.map((r) => ROOM_INFO[r.kind].scene));
  const studio = plan.rooms.some((r) => r.kind === "studio");
  return (Object.keys(SCENES) as SceneId[]).filter((id) => kinds.has(id)).sort((a, b) => (studio ? Number(b === "master") - Number(a === "master") : 0)).map((id, i) => ({
    type: "tour" as const, label: `Enter VR · ${studio && id === "master" ? "Studio" : SCENES[id].name}`, src: `/dubai-marina/interior/pano/${SCENES[id].pano}-4k.jpg`, yaw: SCENES[id].start[0], ...(i === 0 && { start: true }),
  }));
};
const resources: NonNullable<ContractProject["resources"]> = {};
const use: Record<string, { when: Record<string, string>; resource: string }[]> = { plan: [], photos: [], tour: [] };
for (const [type, plan] of Object.entries(PLANS)) {
  const { value, label } = TYPES[type];
  const add = (slot: string, kind: string, name: string, items: ContractMedia[]) => {
    resources[`${slot}-${value}`] = { kind, label: `${label} ${name}`, scope: "project", items };
    use[slot].push({ when: { type: value }, resource: `${slot}-${value}` });
  };
  add("plan", "plan", "plan", [{ type: "image", label: "Unit plan", src: planOf[type] }]);
  add("photos", "gallery", "photos", photosOf(plan));
  add("tour", "tour", "tour", tourOf(plan));
}

// ── Scenes ──

const icon = (name: string) => `${BASE}/icons/${name}.svg`;
fs.mkdirSync(path.join(OUT, "icons"), { recursive: true });
for (const name of ["residence", "city", "palm", "shopping", "clubhouse"]) fs.copyFileSync(path.join(ROOT, "public/projects/coral-bay/icons", `${name}.svg`), path.join(OUT, "icons", `${name}.svg`));

const PLACE = { cafe: ["leisure", "clubhouse", "Café"], mall: ["shopping", "shopping", "Mall"], beach: ["leisure", "palm", "Beach"], hotel: ["stay", "residence", "Hotel"], workspace: ["work", "city", "Workspace"] } as const;
/** Map captions; the card has the full name. */
const SHORT: Record<string, string> = { "andaz-workspace": "Andaz", "palm-mall": "Palm Mall", atlantis: "Atlantis" };
const spot = (lon: number, lat: number) => lonLatToPercent(lon, lat).map(round) as Point;
const scenes: ContractScene[] = [
  {
    id: "uae", title: "United Arab Emirates", image: "/uae/uae-satellite.jpg", size: [3072, 2398], focus: [66, 40], markerFilter: false,
    markers: [
      { id: "palm-pin", label: "Dubai", category: "project", point: spot(55.2708, 25.2048), icon: icon("residence"), link: "palm", callout: { image: "/palm-jumeirah/palm-jumeirah-view.jpg", subtitle: "Palm Jumeirah and Dubai Marina", cta: "Explore" } },
      ...([["Abu Dhabi", 54.3773, 24.4539], ["Al Ain", 55.7447, 24.2075], ["Fujairah", 56.3265, 25.1288]] as const).map(([label, lon, lat]) => ({ id: label.toLowerCase().replace(" ", "-"), label, category: "city", point: spot(lon, lat), icon: icon("city") })),
    ],
  },
  {
    id: "palm", parent: "uae", title: "Palm Jumeirah", image: WIDE_IMAGE, size: WIDE_SIZE, focus: [40, 60], hotspotStyle: "fill", hotspotColor: "#91eee4", hotspotOpacity: { rest: 0.22, lit: 0.42, stroke: 1 }, hotspotBlink: true, showLabels: true, labelStyle: "callout",
    hotspots: [{ id: "dubai-marina", label: "Dubai Marina", points: MARINA_AREA, link: "marina" }],
    markers: PALM_PLACES.map(({ id, name, kind, at }) => ({ id, label: SHORT[id] ?? name, category: PLACE[kind][0], point: at, icon: icon(PLACE[kind][1]), info: { title: name, subtitle: `${PLACE[kind][2]} · Palm Jumeirah` } })),
  },
  {
    id: "marina", parent: "palm", title: "Dubai Marina", image: MARINA_IMAGE, size: MARINA_SIZE, focus: [55, 45], hotspotStyle: "outline", colorBy: "stage", showLabels: true,
    filters: { categories: ["stage"] },
    hotspots: BUILDINGS.map((b) => ({ id: b.id, label: b.name.replace("Marina ", ""), points: b.outline, link: b.id, categories: { stage: b.status } })),
  },
];

/** The part of a photo round a tower, crown included, in the screen's shape. */
function crop(facade: Point[], [W, H]: [number, number]) {
  const xs = facade.map((p) => (p[0] / 100) * W), ys = facade.map((p) => (p[1] / 100) * H);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const height = Math.min(H, Math.round(Math.max((bottom - top) * 1.35, 1000))), width = Math.min(W, Math.round(height * 1.6));
  const at = (centre: number, size: number, max: number) => Math.round(Math.min(max - size, Math.max(0, centre - size / 2)));
  return { left: at((Math.min(...xs) + Math.max(...xs)) / 2, width, W), top: at(top + (bottom - top) * 0.45, height, H), width, height };
}

let count = 0;
for (const b of BUILDINGS) {
  const letter = b.id.slice(-1).toUpperCase();
  const floorId = (n: number) => `${b.id}-f${n}`;
  const shots = SHOTS[b.id].map((shot) => ({ shot, photo: PHOTOS[shot.photo], scene: shot === SHOTS[b.id][0] ? b.id : `${b.id}-${shot.photo}` }));
  for (const { shot, photo, scene } of shots) {
    const box = crop(shot.facade, photo.size);
    const [W, H] = photo.size;
    const inside = ([x, y]: Point): Point => [round((((x / 100) * W - box.left) / box.width) * 100), round((((y / 100) * H - box.top) / box.height) * 100)];
    const src = image("views", scene, JSON.stringify([photo.src, box]), () => sharp(path.join(ROOT, "public", photo.src)).extract(box).resize({ width: 2880, withoutEnlargement: true }));
    const width = Math.min(2880, box.width);
    scenes.push({
      id: scene, parent: "marina", title: b.name, image: src, size: [width, Math.round((box.height / box.width) * width)], focus: inside([(shot.facade[0][0] + shot.facade[1][0]) / 2, (shot.facade[0][1] + shot.facade[3][1]) / 2]),
      hotspotStyle: "fill", hotspotColor: STATUS[b.status].color, hotspotOpacity: { rest: 0.08, lit: 0.75, stroke: 0.4 },
      ...(shots.length > 1 && { angles: shots.map((s) => ({ label: s.photo.label, scene: s.scene })) }),
      hotspots: [...floorBands(shot, b.floors)].reverse().map(([n, points]) => ({ id: `${letter}-F${n}`, label: `Floor ${n}`, link: floorId(n), points: points.map(inside) })),
    });
  }
  for (let n = 1; n <= b.floors; n++) {
    const units = floorUnits(b, n);
    if (units.length !== UNITS_PER_FLOOR) throw new Error(`${b.id} floor ${n}: ${units.length} apartments`);
    const at = boxes(units.map((u) => u.type));
    count += units.length;
    scenes.push({
      id: floorId(n), parent: b.id, title: `Floor ${n}`, floor: n, image: floorImage(units.map((u) => u.type)), size: [2800, 1960], fit: "contain", hotspotStyle: "fill", colorBy: "status", showLabels: true, explore: "Explore Plan",
      filters: { categories: ["status", "type", "view"], ranges: ["price", "area"] },
      hotspots: units.map((u, i): ContractHotspot => ({
        id: `${letter}-${u.number}`, label: `${letter}-${u.number}`, points: percent(at[i].x, at[i].y, at[i].w, at[i].h),
        categories: { type: TYPES[u.type].value, status: u.available ? "available" : "sold", view: u.facing.toLowerCase() },
        // The price of a sold apartment isn't shown, as on the hand-built page.
        values: { ...(u.available && { price: u.priceAed }), area: u.sqft, bedrooms: TYPES[u.type].bedrooms, floor: n },
        info: { title: `Apartment ${letter}-${u.number}`, subtitle: `${TYPES[u.type].label} · Floor ${n} · ${u.facing} view`, media: [{ use: "plan" }, { use: "photos" }, { use: "tour" }] },
      })),
    });
  }
}

const file = path.join(ROOT, "data/pocs/verdes-by-haven/project.json");
const project: ContractProject = {
  schemaVersion: "1.4.0",
  template: { id: "skyline-towers", version: "1.0.0" },
  name: "Verdes by Haven",
  rootScene: "uae",
  theme: { brand: "#0d6b6c" },
  ui: { components: { unitList: { visible: true } } },
  about: {
    demo: true, developer: "Aldar", location: "Dubai Marina, Dubai", tagline: "Eleven towers on the Marina, floor by floor",
    description: "Pick a tower on the skyline, then a floor on its photo, and open an apartment for its plan, photos and 360° tour. The photos are real; tower names, floor plans, availability and prices are sample data.",
    facts: [
      { label: "Towers", value: String(BUILDINGS.length) },
      { label: "Apartments", value: count.toLocaleString("en") },
      { label: "Unit types", value: "Studio to 3 bedrooms" },
      // The licences ask for the photographer to be named where the photo is shown.
      { label: "Tower photos (cropped)", value: [...new Set(Object.values(PHOTOS).map((p) => `${p.credit.by} (${p.credit.licence})`))].join(", ") },
      { label: "Satellite images", value: "NASA (public domain)" },
    ],
  },
  contact: { phone: "+971 0 000 0000", email: "sales@example.com" },
  gallery: Object.values(PHOTOS).map((p) => ({ type: "image" as const, label: `${p.caption} · ${p.credit.by}, ${p.credit.licence}`, src: p.src })),
  markerCategories: {
    project: { label: "Project", color: "#0d6b6c", landmark: true }, city: { label: "Cities", color: "#334155", landmark: true }, stay: { label: "Hotels", color: "#b45309", landmark: true },
    leisure: { label: "Beach & cafés", color: "#0891b2", landmark: true }, shopping: { label: "Shopping", color: "#ea580c", landmark: true }, work: { label: "Workspaces", color: "#4f46e5", landmark: true },
  },
  categories: {
    stage: { label: "Stage", options: Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label, color: s.color })) },
    status: { label: "Status", options: [{ value: "available", label: "Available", color: "#22c55e" }, { value: "reserved", label: "Reserved", color: "#f59e0b" }, { value: "sold", label: "Sold", color: "#ef4444" }] },
    type: { label: "Unit type", options: Object.values(TYPES).map(({ value, label, color }) => ({ value, label, color })) },
    view: { label: "View", options: [{ value: "marina", label: "Marina view" }, { value: "city", label: "City view" }] },
  },
  values: { price: { label: "Price", prefix: "AED" }, area: { label: "Total area", unit: "sq ft" }, bedrooms: { label: "Bedrooms" }, floor: { label: "Floor" } },
  resources, use, scenes,
};
// The Units API standard, as reference:build writes it (`stage` is a tower's, not a unit's).
const { scenes: last, ...rest } = project;
fs.writeFileSync(file, JSON.stringify({ ...rest, dataSource: { units: standardSource(project, ["stage"]) }, scenes: last }, null, 1) + "\n");
const made = jobs.length;
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => { for (let job = queue.shift(); job; job = queue.shift()) await job(); }));
for (const dir of DIRS)
  for (const f of fs.readdirSync(path.join(OUT, dir, "generated"))) {
    const file = path.join(OUT, dir, "generated", f);
    if (!kept.has(file)) fs.rmSync(file);
  }
console.log(`✔ ${BUILDINGS.length} towers, ${scenes.length} scenes, ${count} apartments, ${floorImages.size} floor plans (${made} images drawn)`);
