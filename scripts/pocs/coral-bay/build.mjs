#!/usr/bin/env node
/**
 * Coral Bay Residences: a fictional waterfront project on the team's renders
 * (scripts/pocs/coral-bay/assets) whose focus is the floors of a building:
 * each floor a band on the façade that opens straight onto its floor plan,
 * as on the reference's buildings, with every unit
 * (type, status, price), each with its own plan, photos, tour and full page.
 *
 *   node scripts/pocs/coral-bay/build.mjs
 *
 * Writes public/projects/coral-bay/ and data/pocs/coral-bay/project.json
 * (replaced). Plans are drawn by plan.mjs from the same geometry the unit
 * outlines and areas come from. Interior photos and the 360° rooms are the
 * other POCs' free stock (Pexels; Lumen Ridge's panoramas), copied here.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { printCutsheets } from "./cutsheet.mjs";
import { MARGIN, PX, floorSvg, floorUnits, unitAreas, unitBox, unitPct } from "./plan.mjs";

/** Each floor's outline on its render (image percent): its top and bottom are
 *  the slab lines between floors (the top edge of each white slab, measured on
 *  the image column by column), its ends traced on close-ups of the render —
 *  around the upper slab's rounded end, in to the glass wall, out along the
 *  railing to its own slab. Neighbouring floors share their edge exactly. */
const OUTLINES = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "outlines.json"), "utf8"));

const ROOT = path.resolve(import.meta.dirname, "../../..");
const ASSETS = path.join(import.meta.dirname, "assets");
const PUB = path.join(ROOT, "public/projects/coral-bay");
const BASE = "/projects/coral-bay";
const out = (p) => { fs.mkdirSync(path.dirname(path.join(PUB, p)), { recursive: true }); return path.join(PUB, p); };
const copy = (from, to) => fs.copyFileSync(path.join(ROOT, from), out(to));
const r2 = (n) => +n.toFixed(2);
const fmt = (n) => n.toLocaleString("en-US");

// ---- buildings ------------------------------------------------------------------
/** Floor bands traced on each render (image percent); `typical` floors have the
 *  typical plan, the top one the penthouse plan. Ground = lobby & amenities. */
const BUILDINGS = [
  {
    id: "coral-one", code: "C1", name: "Coral One", image: "coral-one.webp", size: [1774, 887], focus: [50, 46],
    tagline: "Six-storey residence on its own island",
    spec: {
      w: 62, d: 22, cores: [[27, 8]],
      typical: { back: [["1br", 7.5], ["studio", 4.5], ["1br", 7.5], ["1br", 7.5], ["core", 8], ["1br", 7.5], ["1br", 7.5], ["studio", 4.5], ["1br", 7.5]], front: [["3br", 19], ["2br", 12], ["2br", 12], ["3br", 19]] },
      penthouse: { fullDepth: true, back: [], front: [["penthouse", 13.5], ["penthouse", 13.5], ["core", 8], ["penthouse", 13.5], ["penthouse", 13.5]] },
    },
    floors: [
      { n: 5, kind: "penthouse", band: [[23, 18.5], [77, 18.5], [85.5, 25], [85.5, 28], [15.5, 28], [15.5, 25]] },
      { n: 4, kind: "typical", band: [[15.5, 28], [85.5, 28], [85.5, 37.6], [15.5, 37.6]] },
      { n: 3, kind: "typical", band: [[15.5, 37.6], [85.5, 37.6], [85.5, 46.6], [15.5, 46.6]] },
      { n: 2, kind: "typical", band: [[15.5, 46.6], [85.5, 46.6], [85.5, 55.6], [15.5, 55.6]] },
      { n: 1, kind: "typical", band: [[15.5, 55.6], [85.5, 55.6], [85.5, 63.8], [15.5, 63.8]] },
      { n: 0, kind: "lobby", band: [[17, 63.8], [84, 63.8], [84, 74], [17, 74]] },
    ],
  },
  {
    id: "coral-crescent", code: "C2", name: "Coral Crescent", image: "coral-crescent.webp", size: [1672, 941], focus: [50, 48],
    tagline: "Curved terraces facing the open sea",
    spec: {
      w: 46, d: 21, cores: [[19, 8]],
      typical: { back: [["1br", 7.5], ["1br", 7.5], ["studio", 4], ["core", 8], ["studio", 4], ["1br", 7.5], ["1br", 7.5]], front: [["3br", 17], ["2br", 12], ["3br", 17]] },
      penthouse: { fullDepth: true, back: [], front: [["penthouse", 19], ["core", 8], ["penthouse", 19]] },
    },
    floors: [
      { n: 4, kind: "penthouse", band: [[30, 18.5], [75, 18.5], [76, 28.5], [22, 29], [23, 26]] },
      { n: 3, kind: "typical", band: [[22, 29], [76, 28.5], [85, 37], [84.5, 40], [17, 40.5], [17, 37]] },
      { n: 2, kind: "typical", band: [[17, 40.5], [84.5, 40], [87, 47], [86.5, 50], [14, 50.5], [14, 47]] },
      { n: 1, kind: "typical", band: [[14, 50.5], [86.5, 50], [87, 56.5], [86, 59.5], [14.5, 60], [14, 56.5]] },
      { n: 0, kind: "lobby", band: [[19, 60], [83, 59.5], [83, 72], [19, 72]] },
    ],
  },
];

/** `layout`: the type's layout code (the reference's "D1C"), shown in the
 *  unit's specifications and on its cutsheet. */
const TYPES = {
  studio: { label: "Studio", beds: 0, baths: 1, color: "#38bdf8", rate: 30_000, layout: "S1" },
  "1br": { label: "1 Bedroom", beds: 1, baths: 1, color: "#a78bfa", rate: 29_000, layout: "A2" },
  "2br": { label: "2 Bedroom", beds: 2, baths: 2, color: "#34d399", rate: 31_500, layout: "B1" },
  "3br": { label: "3 Bedroom", beds: 3, baths: 3, color: "#fbbf24", rate: 32_500, layout: "C1" },
  penthouse: { label: "Penthouse", beds: 3, baths: 4, color: "#f472b6", rate: 38_000, layout: "P1" },
};
const FEATURES = {
  studio: ["Open-plan living and sleeping", "Fitted kitchenette", "Floor-to-ceiling glazing"],
  "1br": ["Separate bedroom with fitted wardrobe", "Open kitchen", "Floor-to-ceiling glazing"],
  "2br": ["Two bedrooms, two bathrooms", "Sea-view balcony", "Open kitchen and dining"],
  "3br": ["Three bedrooms, master en suite", "Wide sea-view balcony", "Separate kitchen"],
  penthouse: ["Through-floor layout, sea and city views", "Private terrace", "Master suite with walk-in wardrobe"],
};
const COMMON = ["Smart-home controls", "Central air conditioning", "Residents' pool, gym and private beach"];

/** Same input, same result: a stable status per unit. */
function rand(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}
const statusOf = (id, floor) => {
  const r = rand(id);
  const sold = 0.1 + floor * 0.04; // higher floors went first
  return r < sold ? "sold" : r < sold + 0.18 ? "reserved" : "available";
};

// ---- shared media ------------------------------------------------------------------
fs.rmSync(PUB, { recursive: true, force: true });
const INTERIOR = ["living-1", "kitchen-1", "bedroom-1", "living-2", "bedroom-2", "kitchen-2", "living-3", "bedroom-3"];
for (const n of INTERIOR) copy(`public/projects/maserati-island/units/photos/${n}.webp`, `interior/${n}.webp`);
const ROOMS = ["entrance", "kitchen", "living", "master", "bedroom", "bathroom", "terrace"];
for (const n of ROOMS) copy(`public/projects/lumen-ridge/tours/${n}.webp`, `tours/${n}.webp`);
for (const n of ["airplane", "palm", "city", "residence", "shopping", "bus", "park", "lake", "pool", "sports", "clubhouse", "clinic", "school", "fountain", "mosque"])
  copy(`public/projects/uae/icons/${n}.svg`, `icons/${n}.svg`);
copy("public/projects/uae/uae-north.webp", "location/uae.webp");
await sharp(path.join(ASSETS, "location.webp")).toFile(out("location/dubai.webp"));
for (const b of BUILDINGS) await sharp(path.join(ASSETS, b.image)).toFile(out(`buildings/${b.image}`));
// The four-view sheet: each view (without its caption) for the gallery.
const sheet = path.join(ASSETS, "coral-isle-views.webp");
const views = [["front", 0, 0], ["back", 836, 0], ["left", 0, 470], ["right", 836, 470]];
for (const [v, left, top] of views) await sharp(sheet).extract({ left, top, width: 836, height: 395 }).toFile(out(`gallery/isle-${v}.webp`));

/** The 360° tour (Lumen Ridge's rooms and the doorways measured between them). */
const lumen = JSON.parse(fs.readFileSync(path.join(ROOT, "data/pocs/lumen-ridge/project.json"), "utf8"));
const lumenTour = lumen.scenes.flatMap((s) => s.hotspots ?? []).find((h) => (h.info?.media ?? []).filter((m) => m.type === "tour").length >= 7).info.media
  .filter((m) => m.type === "tour").map((m) => ({ ...m, src: m.src.replace("/projects/lumen-ridge/tours/", `${BASE}/tours/`) }));
const tourFor = (beds) => lumenTour.filter((m) => beds >= 2 || !/Bedroom ·|· Bedroom$/.test(m.label) || /Master/.test(m.label))
  .map((m) => ({ ...m, links: (m.links ?? []).filter((l) => beds >= 2 || !/· Bedroom$/.test(l.to)) }));

// ---- plans, units, scenes ----------------------------------------------------------------
const scenes = [];
const allUnits = [];
const cutsheets = new Map();
/** "<building>-<type>" → its unit plan file (under PUB). */
const unitPlan = {};
const buildingScenes = [];
for (const b of BUILDINGS) {
  const plans = {};
  for (const kind of ["typical", "penthouse"]) {
    const units = floorUnits(b.spec, kind === "penthouse");
    const { svg, size } = floorSvg(b.spec, units, `${b.name} · ${kind === "penthouse" ? "Penthouse floor" : "Typical floor"}`);
    const file = `plans/${b.id}-floor-${kind}.webp`;
    await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(out(file));
    plans[kind] = { units, size, src: `${BASE}/${file}`, file };
    // One plan per unit type, cropped from the floor.
    for (const u of units) {
      if (unitPlan[`${b.id}-${u.type}`]) continue;
      // The neighbours inside the margin fade to white, so only this unit reads.
      const box = unitBox(b.spec, u), wall = 6;
      const x = MARGIN + u.x0 * PX - box.left - wall, y = MARGIN + u.y0 * PX - box.top - wall;
      const w = (u.x1 - u.x0) * PX + 2 * wall, h = (u.y1 - u.y0) * PX + 2 * wall;
      const veil = `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}"><path fill-rule="evenodd" fill="#fff" fill-opacity="0.88" d="M0 0H${box.width}V${box.height}H0Z M${x} ${y}h${w}v${h}h${-w}Z"/></svg>`;
      // Named by content, so a redrawn plan never shows from a cache.
      const buf = await sharp(out(file)).extract(box).composite([{ input: Buffer.from(veil) }]).webp({ quality: 88 }).toBuffer();
      const f = `plans/${b.id}-${u.type}-${crypto.createHash("sha1").update(buf).digest("hex").slice(0, 8)}.webp`;
      fs.writeFileSync(out(f), buf);
      unitPlan[`${b.id}-${u.type}`] = f;
    }
  }

  const floorHotspots = [];
  for (const fl of b.floors) {
    fl.band = OUTLINES[b.id][String(fl.n)];
    if (fl.kind === "lobby") {
      floorHotspots.push({
        id: `${b.code}-G`, label: "Ground · Lobby & amenities", points: fl.band, categories: { availability: "amenities" },
        info: {
          title: "Ground floor", subtitle: `${b.name} · lobby & amenities`,
          description: "Double-height lobby with a 24-hour concierge, residents' lounge, gym and spa, kids' club and direct access to the pool deck and private beach.",
          rows: [{ label: "Concierge", value: "24 / 7" }, { label: "Pool deck", value: "Infinity pool & cabanas" }, { label: "Parking", value: "Basement, valet" }],
          media: [`${BASE}/interior/living-2.webp`, `${BASE}/gallery/isle-front.webp`, `${BASE}/gallery/isle-left.webp`]
            .map((src, i) => ({ type: "image", src, label: `Photos · ${i + 1}` })),
        },
      });
      continue;
    }
    const plan = plans[fl.kind];
    const sceneId = `${b.id}-f${fl.n}`;
    const units = plan.units.map((u, k) => {
      const t = TYPES[u.type];
      const id = `${b.code}-${fl.n}${String(k + 1).padStart(2, "0")}`;
      const { interior, balcony } = unitAreas(u);
      const area = r2(interior + balcony);
      const sea = u.side === "front";
      const price = Math.round((interior * t.rate + balcony * t.rate * 0.4) * (1 + fl.n * 0.025) * (sea ? 1.12 : 1) / 5000) * 5000;
      const status = statusOf(id, fl.n);
      const plansrc = `${BASE}/${unitPlan[`${b.id}-${u.type}`]}`;
      return {
        id, label: id.split("-")[1], points: unitPct(b.spec, u),
        categories: { type: u.type, status }, values: { area, interior, balcony, price, floor: fl.n },
        info: {
          title: `Residence ${id}`, subtitle: `${t.label} · Floor ${fl.n} · ${sea ? "Sea" : "City"} view`,
          rows: [
            { label: "Bedrooms", value: t.beds ? String(t.beds) : "Studio" }, { label: "Bathrooms", value: String(t.baths) },
            { label: "View", value: sea ? "Sea" : "City & marina" }, { label: "Parking", value: t.beds >= 3 ? "2" : "1" },
          ],
          media: [
            { type: "image", src: plansrc, label: "Unit plan" },
            ...INTERIOR.slice(0, 4).map((n, i) => ({ type: "image", src: `${BASE}/interior/${n}.webp`, label: `Photos · ${i + 1}` })),
            ...tourFor(t.beds),
          ],
          // The unit's full page (View details), as on the reference: overview,
          // floor plan (its layout / on the floor), cutsheet, VR, interior, gallery.
          details: {
            kind: "unit", title: `Unit ${id}`, subtitle: [t.label, b.name], status, demo: true,
            image: `${BASE}/interior/${INTERIOR[(k % 3) * 3 % INTERIOR.length]}.webp`,
            stats: [
              { label: "Total area", value: area, unit: "m²" }, { label: "Bedrooms", value: t.beds },
              { label: "Bathrooms", value: t.baths }, { label: "Parking", value: t.beds >= 3 ? 2 : 1 },
            ],
            specs: [
              { label: "Type", value: t.label }, { label: "Layout", value: `${b.code}-${t.layout}` },
              { label: "Internal (m²)", value: String(r2(interior)) }, { label: "Balcony / terrace (m²)", value: String(r2(balcony)) },
              { label: "Total (m²)", value: String(area) }, { label: "View", value: sea ? "Sea" : "City & marina" },
              { label: "Price", value: `AED ${fmt(price)}` },
            ],
            location: [
              { label: "City", value: "Dubai" }, { label: "Community", value: "Jumeirah · Coral Bay" },
              { label: "Building", value: b.name }, { label: "Floor", value: String(fl.n) },
            ],
            plan: plansrc, cutsheet: `${BASE}/cutsheets/${b.id}-${u.type}.pdf`,
            onFloor: { image: plan.src, size: plan.size, outline: unitPct(b.spec, u) },
            tour: tourFor(t.beds),
            interior: INTERIOR.map((n) => `${BASE}/interior/${n}.webp`),
            gallery: [`${BASE}/buildings/${b.image}`, ...BUILDINGS.filter((o) => o !== b).map((o) => `${BASE}/buildings/${o.image}`), ...views.map(([v]) => `${BASE}/gallery/isle-${v}.webp`)],
          },
        },
      };
    });
    for (const [k, u] of plan.units.entries()) {
      const key = `${b.id}-${u.type}`;
      if (cutsheets.has(key)) continue;
      const t = TYPES[u.type], { interior, balcony } = unitAreas(u);
      cutsheets.set(key, {
        out: out(`cutsheets/${key}.pdf`), plan: out(unitPlan[key]),
        title: `${t.label} · ${b.code}-${t.layout}`, subtitle: `${b.name} · Coral Bay Residences, Jumeirah, Dubai`,
        rows: [["Type", t.label], ["Layout", `${b.code}-${t.layout}`], ["Bedrooms", t.beds || "Studio"], ["Bathrooms", t.baths],
          ["Internal", `${r2(interior)} m²`], ["Balcony / terrace", `${r2(balcony)} m²`], ["Total", `${r2(interior + balcony)} m²`], ["Parking", t.beds >= 3 ? 2 : 1]],
        features: [...FEATURES[u.type], ...COMMON],
        footer: `Typical layout for this type (e.g. ${units[k].id}); units may be mirrored or differ slightly. Fictional demo, sample data.`,
      });
    }
    // Every floor keeps something to show: at least one residence on sale.
    if (!units.some((u) => u.categories.status === "available")) units.at(-1).categories.status = "available";
    allUnits.push(...units.map((u) => ({ ...u, building: b.name, floor: fl.n })));
    const left = units.filter((u) => u.categories.status === "available");
    const availability = left.length === 0 ? "sold-out" : left.length / units.length < 0.35 ? "limited" : "available";
    scenes.push({
      id: sceneId, parent: b.id, title: fl.kind === "penthouse" ? `Floor ${fl.n} · Penthouses` : `Floor ${fl.n}`, floor: fl.n,
      image: plan.src, size: plan.size, fit: "contain", hotspotStyle: "fill", colorBy: "type", showLabels: true, explore: "Explore Plan",
      filters: { categories: ["type", "status"], ranges: ["area", "price"], search: true },
      hotspots: units,
    });
    // No card: a click on a floor opens its plan straight away (as on the
    // reference's buildings: floor → floor plan → unit → unit page).
    floorHotspots.push({
      id: `${b.code}-F${fl.n}`, label: fl.kind === "penthouse" ? `Floor ${fl.n} · Penthouses` : `Floor ${fl.n}`, link: sceneId, points: fl.band,
      categories: { availability },
    });
  }
  buildingScenes.push({
    id: b.id, parent: "dubai", title: b.name, image: `${BASE}/buildings/${b.image}`, size: b.size, focus: b.focus,
    // The render as it is; a floor shows (white) only while hovered or picked.
    hotspotStyle: "hidden", hotspotColor: "#ffffff", hotspotOpacity: { rest: 0, lit: 0.55 }, explore: "Explore floor",
    hotspots: floorHotspots,
  });
}

// ---- location & map ------------------------------------------------------------------
const mk = (id, label, category, point, icon, info, link) => ({ id, label, category, point, icon: `${BASE}/icons/${icon}.svg`, ...(info ? { info } : {}), ...(link ? { link } : {}) });
const place = (title, sub, description, rows, tag) => ({ title, subtitle: sub, description, tag, rows: rows?.map(([label, value]) => ({ label, value })) });
const map = {
  id: "uae", title: "United Arab Emirates", image: `${BASE}/location/uae.webp`, size: [1536, 1199], focus: [50, 50], markerFilter: false,
  markers: [
    mk("coral-bay", "Coral Bay", "project", [51.2, 40.8], "residence", null, "dubai"),
    mk("dubai-city", "Dubai", "city", [56.26, 35.48], "city", place("Dubai", "City", "Coral Bay sits on the Jumeirah coast, 15 minutes from Downtown Dubai.", [["Downtown", "15 min"]], "Open")),
    mk("abu-dhabi", "Abu Dhabi", "city", [31.19, 65.71], "city", place("Abu Dhabi", "City", "The capital, about 140 km along the E11.", [["Drive", "1 h 30 min"]], "Capital")),
  ],
};
/** Ways to the places nearby from either residence. The times are the ones
 *  under "nearby"; the distances are sample figures. [to, mode, km, minutes, points it passes] */
const ROUTES = BUILDINGS.flatMap((b, i) => {
  const start = [[13.6, 27.4], [27, 19.5]][i];
  return [
    ["beach", "walk", 0.4, 5, []],
    ["beach", "drive", 0.9, 3, []],
    ["port", "drive", 5.2, 10, []],
    ["difc", "drive", 7.8, 12, [[start[0] + 12, 40], [46, 47]]],
    ["szr", "drive", 6.1, 8, [[start[0] + 5, 42], [27, 58]]],
    ["park", "drive", 9.4, 15, [[start[0] + 12, 40], [46, 47], [60, 57]]],
    ["mall", "drive", 7.2, 12, []],
    ["airport", "drive", 18.5, 25, []],
  ].map(([to, mode, distance, minutes, via]) => ({ id: `${b.id}-${to}-${mode}`, from: `${b.id}-pin`, to, ...(via.length && { via }), mode, distance, minutes }));
});
const dubai = {
  id: "dubai", parent: "uae", title: "Coral Bay · Jumeirah, Dubai", image: `${BASE}/location/dubai.webp`, size: [3840, 2560], focus: [40, 40],
  markers: [
    // The two residences as rich callouts (photo, tagline, action), each on land:
    // Coral One just behind the Jumeirah beach, Coral Crescent on the Port Rashid peninsula.
    ...BUILDINGS.map((b, i) => ({
      ...mk(`${b.id}-pin`, b.name, "project", [[13.6, 27.4], [27, 19.5]][i], "residence", null, b.id),
      callout: { image: `${BASE}/buildings/${b.image}`, subtitle: b.tagline, cta: "Explore floors" },
    })),
    mk("beach", "Jumeirah Beach", "leisure", [6, 27], "palm", place("Jumeirah Beach", "Parks & leisure", "Open public beach with a running track, cafés and lifeguards.", [["Walk", "5 min"]], "Open")),
    mk("port", "Port Rashid & Cruise Terminal", "transport", [44, 13.5], "lake", place("Port Rashid", "Transport", "Dubai's cruise terminal and the Queen Elizabeth 2 hotel.", [["Drive", "10 min"]], "Open")),
    mk("difc", "DIFC & Business District", "city", [58, 40], "city", place("DIFC", "Business", "The financial centre's offices, galleries and restaurants.", [["Drive", "12 min"]], "Open")),
    mk("szr", "Sheikh Zayed Road & Metro", "transport", [30, 74], "bus", place("Sheikh Zayed Road", "Transport", "The city's main artery, with the Red Line metro alongside.", [["Metro station", "8 min"]], "Open")),
    mk("park", "Downtown Park", "leisure", [72, 62], "park", place("Downtown Park", "Parks & leisure", "Shaded lawns and a lake below the towers.", [["Drive", "15 min"]], "Open")),
    mk("mall", "City Walk & Malls", "retail", [86, 33], "shopping", place("City Walk", "Retail & dining", "Open-air shopping, dining and Dubai Mall nearby.", [["Drive", "12 min"]], "Open")),
    mk("airport", "DXB Airport", "transport", [94, 14], "airplane", place("Dubai International Airport", "Transport", "One of the world's busiest airports.", [["Drive", "25 min"]], "Open")),
  ],
  routes: ROUTES,
};

const project = {
  name: "Coral Bay Residences",
  rootScene: "uae",
  theme: { brand: "#0e7490" },
  // The standard layout, spelled out (contract/ui.ts): change it here, or a rebuild puts this back.
  ui: {
    preset: "sidebar-left",
    components: {
      filter: { visible: true, position: "left", collapsed: false, width: 320 },
      search: { visible: true },
      unitList: { visible: true },
      legend: { visible: true, position: "bottom" },
      markerBar: { visible: true },
      floorPicker: { visible: true, position: "bottom-right" },
      zoomControls: { visible: true, position: "bottom-right" },
      projectTools: { visible: true, position: "bottom-right" },
      breadcrumb: { visible: true },
      detailPanel: { visible: true, position: "right", mode: "panel", width: 320 },
    },
    mobile: { filter: { collapsed: true } },
  },
  about: {
    demo: true, developer: "Coral Bay Developments (fictional)", location: "Jumeirah, Dubai",
    tagline: "Island residences on the Jumeirah coast",
    description: "Two boutique residence buildings on their own islands: studios to three-bedroom residences and sky penthouses, every one with a balcony or terrace, a private beach, infinity pool and a 24-hour concierge. Pick a building, then a floor, to see every residence by type and status, its plan, photos and a guided 360° tour.",
    facts: [
      { label: "Buildings", value: "Coral One (G + 5), Coral Crescent (G + 4)" },
      { label: "Residences", value: `${allUnits.length} · studios to penthouses` },
      { label: "Sizes", value: `${Math.round(Math.min(...allUnits.map((u) => u.values.area)))} – ${Math.round(Math.max(...allUnits.map((u) => u.values.area)))} m²` },
      { label: "Starting price", value: `AED ${fmt(Math.min(...allUnits.map((u) => u.values.price)))}` },
      { label: "Handover", value: "Q3 2028" },
      { label: "Ownership", value: "Freehold" },
    ],
  },
  contact: { phone: "+971 0 000 0000", whatsapp: "+971 0 000 0000", email: "sales@example.com" },
  gallery: [
    { type: "image", label: "Coral One", src: `${BASE}/buildings/coral-one.webp` },
    { type: "image", label: "Coral Crescent", src: `${BASE}/buildings/coral-crescent.webp` },
    ...views.map(([v]) => ({ type: "image", label: `Island residence · ${v}`, src: `${BASE}/gallery/isle-${v}.webp` })),
    ...INTERIOR.slice(0, 4).map((n) => ({ type: "image", label: "Interior", src: `${BASE}/interior/${n}.webp` })),
  ],
  paymentPlans: [
    { name: "60 / 40", steps: [{ label: "Booking", value: "20%" }, { label: "During construction", value: "40% (4 instalments)" }, { label: "On handover", value: "40%" }, { label: "Total", value: "100%" }] },
    { name: "Post-handover", steps: [{ label: "Booking", value: "10%" }, { label: "During construction", value: "40%" }, { label: "After handover", value: "50% over 3 years" }, { label: "Total", value: "100%" }] },
  ],
  nearby: [
    { label: "Jumeirah Beach", distance: "5 min" }, { label: "Port Rashid", distance: "10 min" }, { label: "DIFC", distance: "12 min" },
    { label: "City Walk", distance: "12 min" }, { label: "Downtown Dubai", distance: "15 min" }, { label: "DXB Airport", distance: "25 min" },
  ],
  amenities: { pool: "Infinity pool", gym: "Gym", spa: "Spa & sauna", beach: "Private beach", kids: "Kids' club", concierge: "24 / 7 concierge", smart: "Smart home", parking: "Covered parking" },
  markerCategories: {
    project: { label: "Coral Bay", color: "#0e7490", landmark: true, icon: `${BASE}/icons/residence.svg` },
    city: { label: "City", color: "#0f172a", landmark: true, icon: `${BASE}/icons/city.svg` },
    leisure: { label: "Parks & beach", color: "#16a34a", landmark: true, icon: `${BASE}/icons/park.svg` },
    retail: { label: "Shopping", color: "#d97706", landmark: true, icon: `${BASE}/icons/shopping.svg` },
    transport: { label: "Transport", color: "#475569", landmark: true, icon: `${BASE}/icons/bus.svg` },
  },
  categories: {
    availability: { label: "Availability", options: [
      { value: "available", label: "Available", color: "#22c55e" }, { value: "limited", label: "Few left", color: "#f59e0b" },
      { value: "sold-out", label: "Sold out", color: "#ef4444" }, { value: "amenities", label: "Lobby & amenities", color: "#38bdf8" }] },
    type: { label: "Residence type", options: Object.entries(TYPES).map(([value, t]) => ({ value, label: t.label, color: t.color })) },
    status: { label: "Status", options: [
      { value: "available", label: "Available", color: "#22c55e" }, { value: "reserved", label: "Reserved", color: "#f59e0b" }, { value: "sold", label: "Sold", color: "#ef4444" }] },
  },
  values: {
    area: { label: "Total area", unit: "m²" }, interior: { label: "Interior", unit: "m²" }, balcony: { label: "Balcony / terrace", unit: "m²" },
    price: { label: "Price", prefix: "AED" }, floor: { label: "Floor" },
  },
  scenes: [map, dubai, ...buildingScenes, ...scenes],
};
fs.mkdirSync(path.join(ROOT, "data/pocs/coral-bay"), { recursive: true });
await printCutsheets([...cutsheets.values()]);
fs.writeFileSync(path.join(ROOT, "data/pocs/coral-bay/project.json"), JSON.stringify(project, null, 1) + "\n");
console.log(`✔ ${project.scenes.length} scenes, ${allUnits.length} residences; ${fs.readdirSync(path.join(PUB, "plans")).length} plans`);
