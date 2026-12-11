#!/usr/bin/env node
/**
 * Imports a project from the SVG editor (svg-footprint-generator) into
 * data/project.json + public/projects/<slug>/.
 *
 *   npm run import-editor -- ~/Downloads/new-project.json
 *
 * Input: the editor's "Download backup (project + images)" file (images
 * embedded as data URLs). Images are converted to WebP (≤ 4000 px wide).
 *
 * Mapping: scene → scene (parent = the scene whose shape links to it; id and
 * title from the editor's scene); polygon → hotspot; pin → marker; lines are
 * skipped. Editor `details` keyed by a hotspot id become its status / typology
 * and area / gfa. Those editor detail fields also create the corresponding
 * project categories / values, status colours, and filters on scenes that
 * contain the data.
 *
 * Re-importing refreshes the editor-provided detail fields (status, typology,
 * area and GFA), including their filter definitions. Other hand-authored
 * hotspot data and project settings are kept. The old file is saved as
 * data/project.previous.json.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data", "project.json");
const fail = (msg) => (console.error(`✖ ${msg}`), process.exit(1));

const file = process.argv[2];
if (!file) fail("Usage: npm run import-editor -- <editor-backup.json>");
const src = JSON.parse(fs.readFileSync(file, "utf8"));
if (!Array.isArray(src.scenes)) fail("Not an editor project (no scenes).");

const slug = (s) => String(s).toLowerCase().replace(/([a-z])(\d)/g, "$1-$2").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const name = slug(src.title || path.basename(file, ".json"));
const outDir = path.join(ROOT, "public", "projects", name);
fs.mkdirSync(outDir, { recursive: true });

// Scene ids/titles from the editor's scene (the start scene is the overview); parents from links.
const parentOf = {};
for (const s of src.scenes) for (const sh of s.shapes ?? []) if (sh.link) parentOf[sh.link] = s.id;
const used = new Set();
const idOf = Object.fromEntries(src.scenes.map((s) => {
  let id = s.id === src.startScene ? "overview" : slug(s.id || s.title) || "scene";
  while (used.has(id)) id += "-2";
  used.add(id);
  return [s.id, id];
}));

/** An embedded image → public/projects/<name>/<scene>.webp (its URL). */
async function saveImage(ref, sceneId) {
  const data = src.images?.[ref] ?? ref;
  const match = /^data:[^;]+;base64,(.+)$/.exec(data);
  if (!match) fail(`Scene "${sceneId}": image ${String(ref).slice(0, 40)} is not embedded — use the editor's backup download.`);
  await sharp(Buffer.from(match[1], "base64")).resize({ width: 4000, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(outDir, `${sceneId}.webp`));
  return `/projects/${name}/${sceneId}.webp`;
}

const pct = (pts) => pts.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
const details = src.details ?? {};
const CATEGORY_FIELDS = [
  { id: "status", label: "Status", source: "status" },
  { id: "typology", label: "Typology", source: "mdTypology" },
];
const VALUE_FIELDS = [
  { id: "area", label: "Plot area", unit: "m²", source: "mdPlotArea" },
  { id: "gfa", label: "GFA", unit: "m²", source: "gfa" },
];
const IMPORTED_CATEGORY_IDS = new Set(CATEGORY_FIELDS.map((field) => field.id));
const IMPORTED_VALUE_IDS = new Set(VALUE_FIELDS.map((field) => field.id));
const STATUS_COLORS = {
  available: "#22c55e", booked: "#f59e0b", blocked: "#94a3b8", sold: "#ef4444", unassigned: "#64748b",
};
const STATUS_FALLBACK_COLORS = ["#0ea5e9", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

const optionLabel = (value) => value.split("-").map((word) => (/^\d+br$/i.test(word) ? `${word.slice(0, -2)}BR` : word.charAt(0).toUpperCase() + word.slice(1))).join(" ");
const fromDetails = (d) => {
  const categories = Object.fromEntries(CATEGORY_FIELDS.map((field) => [field.id, typeof d?.[field.source] === "string" && d[field.source].trim() ? slug(d[field.source]) : undefined]).filter(([, value]) => value));
  const values = Object.fromEntries(VALUE_FIELDS.map((field) => [field.id, d?.[field.source]]).filter(([, value]) => typeof value === "number" && Number.isFinite(value)));
  return {
    ...(Object.keys(categories).length && { categories }),
    ...(Object.keys(values).length && { values }),
  };
};

const scenes = [];
for (const s of src.scenes) {
  const id = idOf[s.id];
  const shapes = s.shapes ?? [];
  const hotspots = shapes.filter((sh) => sh.kind === "polygon" && sh.points?.length >= 3).map((sh) => ({
    id: sh.id, label: sh.label || sh.id, points: pct(sh.points),
    ...(sh.link && idOf[sh.link] && { link: idOf[sh.link] }),
    ...(sh.url && { href: sh.url }),
    ...fromDetails(details[sh.id]),
  }));
  const markers = shapes.filter((sh) => sh.kind === "pin" && sh.points?.length).map((sh) => ({ id: sh.id, label: sh.label || sh.id, point: pct(sh.points)[0] }));
  scenes.push({
    id, ...(parentOf[s.id] && { parent: idOf[parentOf[s.id]] }),
    title: s.id === src.startScene ? src.title || "Overview" : s.title || s.id,
    image: await saveImage(s.image, id), size: [s.width, s.height],
    ...(hotspots.length ? { hotspotStyle: "fill" } : { fit: "contain" }),
    ...(hotspots.length && { hotspots }), ...(markers.length && { markers }),
  });
}

// Keep the current file's data for everything that matches by id. An empty
// project (the placeholder ensure-project writes) counts as none.
const current = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, "utf8")) : null;
const old = current?.scenes?.length ? current : null;
const keep = (fresh, prev, geometry) => (prev ? { ...prev, ...Object.fromEntries(geometry.map((k) => [k, fresh[k]])), id: fresh.id } : fresh);

/** Keep hand-authored detail fields, but make the editor's four fields match
 * the backup on every import so the generated filters cannot become stale. */
const mergeHotspot = (fresh, prev) => {
  if (!prev) return fresh;
  const hotspot = keep(fresh, prev, ["points", "link"]);
  const categories = { ...hotspot.categories };
  const values = { ...hotspot.values };
  for (const id of IMPORTED_CATEGORY_IDS) delete categories[id];
  for (const id of IMPORTED_VALUE_IDS) delete values[id];
  Object.assign(categories, fresh.categories);
  Object.assign(values, fresh.values);
  if (Object.keys(categories).length) hotspot.categories = categories;
  else delete hotspot.categories;
  if (Object.keys(values).length) hotspot.values = values;
  else delete hotspot.values;
  return hotspot;
};

const fieldsPresent = (hotspots, kind, fields) => fields.filter((field) => hotspots.some((hotspot) => kind === "category" ? hotspot.categories?.[field.id] : typeof hotspot.values?.[field.id] === "number"));

/** Add or refresh importer-managed filters, while retaining filters for any
 * additional fields that were configured by hand. */
const configureFilters = (scene) => {
  const categoryFields = fieldsPresent(scene.hotspots ?? [], "category", CATEGORY_FIELDS);
  const valueFields = fieldsPresent(scene.hotspots ?? [], "value", VALUE_FIELDS);
  const previous = scene.filters;
  const hasImportedFilters = previous?.categories?.some((id) => IMPORTED_CATEGORY_IDS.has(id)) || previous?.ranges?.some((id) => IMPORTED_VALUE_IDS.has(id));
  if (!categoryFields.length && !valueFields.length && !hasImportedFilters) return scene;

  const categories = [...(previous?.categories ?? []).filter((id) => !IMPORTED_CATEGORY_IDS.has(id)), ...categoryFields.map((field) => field.id)];
  const ranges = [...(previous?.ranges ?? []).filter((id) => !IMPORTED_VALUE_IDS.has(id)), ...valueFields.map((field) => field.id)];
  if (categories.length || ranges.length) {
    scene.filters = {
      ...(categories.length && { categories }),
      ...(ranges.length && { ranges }),
      search: previous?.search ?? true,
    };
  } else {
    delete scene.filters;
  }

  if (categoryFields.some((field) => field.id === "status")) {
    if (!scene.colorBy || scene.colorBy === "status") scene.colorBy = "status";
  } else if (scene.colorBy === "status") {
    delete scene.colorBy;
  }
  return scene;
};

const generatedCategories = (scenes, existing = {}) => Object.fromEntries(CATEGORY_FIELDS.flatMap((field) => {
  const optionValues = [];
  for (const scene of scenes) for (const hotspot of scene.hotspots ?? []) {
    const value = hotspot.categories?.[field.id];
    if (value && !optionValues.includes(value)) optionValues.push(value);
  }
  if (!optionValues.length) return [];
  const previous = existing[field.id];
  const previousOptions = new Map(previous?.options?.map((option) => [option.value, option]));
  return [[field.id, {
    label: previous?.label ?? field.label,
    options: optionValues.map((value, index) => {
      const option = previousOptions.get(value);
      const color = option?.color ?? (field.id === "status" ? STATUS_COLORS[value] ?? STATUS_FALLBACK_COLORS[index % STATUS_FALLBACK_COLORS.length] : undefined);
      return { value, label: option?.label ?? optionLabel(value), ...(color && { color }) };
    }),
  }]];
}));

const generatedValues = (scenes, existing = {}) => Object.fromEntries(VALUE_FIELDS.flatMap((field) => {
  const present = scenes.some((scene) => scene.hotspots?.some((hotspot) => typeof hotspot.values?.[field.id] === "number"));
  if (!present) return [];
  const previous = existing[field.id];
  return [[field.id, { label: previous?.label ?? field.label, unit: previous?.unit ?? field.unit }]];
}));

const merged = scenes.map((s) => {
  const prev = old?.scenes?.find((p) => p.id === s.id);
  const byId = (list, k) => new Map((list ?? []).map((x) => [x.id, x])).get(k);
  return configureFilters({
    ...keep(s, prev, ["image", "size", "parent"]),
    ...(s.hotspots && { hotspots: s.hotspots.map((h) => mergeHotspot(h, byId(prev?.hotspots, h.id))) }),
    ...(s.markers && { markers: s.markers.map((m) => keep(m, byId(prev?.markers, m.id), ["point"])) }),
  });
});
const refreshedCategories = generatedCategories(merged, old?.categories);
const refreshedValues = generatedValues(merged, old?.values);
const project = {
  name: old?.name || src.title || name,
  rootScene: idOf[src.startScene] ?? merged[0].id,
  ...(old?.theme && { theme: old.theme }),
  categories: { ...old?.categories, ...refreshedCategories },
  values: { ...old?.values, ...refreshedValues },
  scenes: merged,
};

for (const id of IMPORTED_CATEGORY_IDS) if (!Object.hasOwn(refreshedCategories, id)) delete project.categories[id];
for (const id of IMPORTED_VALUE_IDS) if (!Object.hasOwn(refreshedValues, id)) delete project.values[id];

if (old) fs.copyFileSync(DATA, path.join(ROOT, "data", "project.previous.json"));
fs.writeFileSync(DATA, JSON.stringify(project, null, 1) + "\n");
const count = (k) => merged.reduce((n, s) => n + (s[k]?.length ?? 0), 0);
console.log(`✔ ${merged.length} scenes, ${count("hotspots")} hotspots, ${count("markers")} markers → data/project.json, images → public/projects/${name}/`);
