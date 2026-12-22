#!/usr/bin/env node
/**
 * UAE · Cluster MT05: a villa on every outlined house of the residential
 * aerial (public/projects/uae/city-4.webp), on the POC's own villa pages,
 * plans and photos.
 *
 *   node scripts/pocs/uae/cluster-mt05.mjs
 *
 * Outlines: cluster-mt05-roofs.json (percent of the image, top to bottom, with
 * the roof's size), found by colour and checked by eye. The type follows the
 * roof's size; statuses and prices are samples, the same on every run.
 * Patches data/pocs/uae/project.json; then run `npm run reference:build`.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const FILE = path.join(ROOT, "data/pocs/uae/project.json");
const roofs = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "cluster-mt05-roofs.json"), "utf8"));
const project = JSON.parse(fs.readFileSync(FILE, "utf8"));
const scene = (id) => project.scenes.find((s) => s.id === id);

/** By roof size: beds, plot and built area, base price, allowed expansion, and the villa page there is for it. */
const TYPES = [
  { upTo: 850, beds: 4, area: 800, gfa: 532.9, price: 2545000, extra: 105, link: "villa-4bed" },
  { upTo: 1300, beds: 5, area: 900, gfa: 609.6, price: 3120000, extra: 70 },
  { upTo: Infinity, beds: 6, area: 1000, gfa: 685.4, price: 3720000, extra: 70, link: "villa-6bed" },
];
/** A mix that looks like a cluster half sold; repeats every 11 villas. */
const MIX = ["available", "sold", "available", "reserved", "available", "booked", "available", "sold", "blocked", "available", "sold"];

const villas = roofs.map((r, i) => {
  const t = TYPES.find((x) => r.area <= x.upTo);
  const id = `MT05-V${t.beds}-${String(i + 1).padStart(3, "0")}`;
  return {
    id, label: id, points: r.points, ...(t.link && { link: t.link }),
    categories: { status: MIX[(i * 7) % MIX.length], typology: `villa-${t.beds}br` },
    values: { area: t.area, gfa: t.gfa, price: t.price + (i % 4) * 25000 },
    info: {
      title: id,
      subtitle: `Villa ${t.beds}BR · Façade Type 2 · Cluster MT05`,
      rows: [
        { label: "Bedrooms", value: String(t.beds) },
        { label: "Parking", value: "2" },
        { label: "Allowed expansion", value: `${t.extra} m²` },
        { label: "Zone", value: "Al Nabbagh, Al Ain" },
      ],
    },
  };
});

const cluster = scene("cluster-mt05");
Object.assign(cluster, { image: "/projects/uae/city-4.webp", size: [4000, 3000], focus: [47, 51], hotspotOpacity: { rest: 0.45, lit: 0.75, stroke: 1 }, hotspots: villas });
delete cluster.hotspotBlink;
cluster.palette = scene("cluster-mt07").palette;
// The amenities, at places of this photo that suit them.
const AT = { "island-park": [42.7, 32.6], "mt05-club": [57.5, 38], grocery: [46.8, 45.2], nursery: [35.8, 62], "mt05-mosque": [64.6, 52.2], "lake-promenade": [27, 40] };
const NEW = {
  "island-park": { label: "Neighbourhood Park", description: "Lawns, shade and a playground in the middle of the cluster." },
  "lake-promenade": { label: "Green Trail", description: "A walking and cycling trail along the edge of the community, down to the lake." },
};
cluster.markers = cluster.markers.filter((m) => AT[m.id]).map((m) => ({
  ...m, point: AT[m.id],
  ...(NEW[m.id] && { label: NEW[m.id].label, info: { ...m.info, title: NEW[m.id].label, description: NEW[m.id].description } }),
}));

// The 4-bedroom page describes one of the villas drawn here.
const shown = villas.find((v) => v.categories.typology === "villa-4br" && v.categories.status === "available");
const d = scene("villa-4bed").details;
Object.assign(d, { title: shown.id, unitRef: shown.id, status: shown.categories.status });
for (const s of d.stats) if (s.label === "Price") s.value = shown.values.price;
for (const s of d.specs) if (s.label === "Plot ID") s.value = shown.id;

// Its card on the district view says what the cluster has.
const card = scene("lakeside").hotspots.find((h) => h.link === "cluster-mt05").info;
card.description = "Family villas on quiet, tree-lined streets a short walk from the lake, with a clubhouse, a park and a nursery inside the cluster.";
const FACTS = {
  "Villa plots": String(villas.length),
  "Plot sizes": "800 – 1,000 m²",
  "Starting price": `AED ${(Math.min(...villas.map((v) => v.values.price)) / 1e6).toFixed(2)}M`,
};
for (const r of card.rows) r.value = FACTS[r.label] ?? r.value;

// One ID everywhere: a shape's own id is the unit's in the API.
for (const s of project.scenes) for (const h of s.hotspots ?? []) delete h.unitRef;
scene("villa-6bed").details.unitRef = scene("villa-6bed").details.title;

fs.writeFileSync(FILE, JSON.stringify(project, null, 1) + "\n");
const count = (f) => Object.entries(villas.reduce((n, v) => ({ ...n, [f(v)]: (n[f(v)] ?? 0) + 1 }), {})).map(([k, n]) => `${n} ${k}`).join(", ");
console.log(`✔ cluster-mt05: ${villas.length} villas (${count((v) => v.categories.typology)}; ${count((v) => v.categories.status)})`);
