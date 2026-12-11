/**
 * A furnished 3D "dollhouse" (GLB) of one apartment of a floor (geom.mjs
 * format): floors, walls with door openings, glazed façade and balconies,
 * built from the same geometry as the plan drawing, furnished with free CC0
 * models from Poly Haven (polyhaven.com, downloaded once into
 * .cache/maserati-island/models/). Shown in the viewer with <model-viewer>.
 *
 * Plan x → 3D x, plan y → 3D z, y up, metres. The model is turned so the
 * façade faces −z (model-viewer's camera opens on that side) and centred.
 * Poly Haven models are real-world size, facing +z.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { Document, NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, mergeDocuments, prune, quantize, textureCompress, weld } from "@gltf-transform/functions";
import { add, centroid, footprint, mul, sub, triangulate, unit as norm } from "./geom.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const CACHE = path.resolve(".cache/maserati-island/models");
const UA = { "User-Agent": "interactive-map-platform POC asset build (Poly Haven CC0 models)" };

/** The Poly Haven models used, and what they are (for CREDITS.md). */
export const FURNITURE = {
  sofa: ["sofa_02", "Sofa"],
  coffee: ["modern_coffee_table_01", "Coffee table", 90], // its length runs front to back: turned across
  lounge: ["mid_century_lounge_chair", "Lounge chair"],
  console: ["modern_wooden_cabinet", "TV cabinet"],
  plant: ["potted_plant_04", "Potted plant"],
  table: ["round_wooden_table_01", "Dining table"],
  chair: ["dining_chair_02", "Dining chair"],
  stove: ["electric_stove", "Cooker"],
  bed: ["GothicBed_01", "Bed"],
  night: ["painted_wooden_nightstand", "Nightstand"],
};
/** Scaled to the width the plan gives them; the rest keep their real size. */
const FIT = new Set(["sofa", "console", "table", "bed"]);

/** Downloads a model's 1k glTF (and its bin and textures) unless cached; returns the .gltf path. */
async function fetchModel(id) {
  const dir = path.join(CACHE, id);
  const done = path.join(dir, `${id}.gltf`);
  if (fs.existsSync(done)) return done;
  const files = await (await fetch(`https://api.polyhaven.com/files/${id}`, { headers: UA })).json();
  const g = files.gltf["1k"].gltf;
  const get = async (url, to) => {
    const r = await fetch(url, { headers: UA });
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, Buffer.from(await r.arrayBuffer()));
  };
  for (const [rel, f] of Object.entries(g.include)) await get(f.url, path.join(dir, rel));
  await get(g.url, done);
  return done;
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const COLOURS = {
  wall: [0.95, 0.94, 0.92, 1], facade: [0.86, 0.85, 0.83, 1], glass: [0.62, 0.78, 0.86, 0.28],
  wood: [0.74, 0.58, 0.42, 1], tile: [0.86, 0.88, 0.89, 1], stone: [0.8, 0.78, 0.74, 1], slab: [0.55, 0.54, 0.52, 1],
  counter: [0.93, 0.92, 0.9, 1], cabinet: [0.33, 0.27, 0.22, 1], white: [0.98, 0.98, 0.98, 1], rug: [0.62, 0.6, 0.56, 1],
};
const FLOOR = { living: "wood", studio: "wood", master: "wood", bedroom: "wood", dining: "wood", kitchen: "tile", bath: "tile", entry: "stone", hall: "stone", store: "stone" };
const H = 2.7; // wall height

/** Prisms (a plan polygon from y0 to y1), batched into one primitive per material. */
function shell(doc, buffer) {
  const batches = new Map();
  const quad = (b, ps, n) => { const base = b.pos.length / 3; for (const p of ps) { b.pos.push(...p); b.nor.push(...n); } b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); };
  const prism = (mat, poly, y0, y1) => {
    if (!batches.has(mat)) batches.set(mat, { pos: [], nor: [], idx: [] });
    const b = batches.get(mat);
    // Counter-clockwise seen from above (+y), so the caps' and sides' normals point out.
    const area = poly.reduce((s, p, i) => s + p[0] * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * p[1], 0);
    const pts = area > 0 ? [...poly].reverse() : poly;
    for (const [y, up] of [[y1, 1], [y0, -1]]) {
      const base = b.pos.length / 3;
      for (const [x, z] of pts) { b.pos.push(x, y, z); b.nor.push(0, up, 0); }
      for (const [i, j, k] of triangulate(pts)) b.idx.push(...(up > 0 ? [base + i, base + k, base + j] : [base + i, base + j, base + k]));
    }
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], n = norm([q[1] - p[1], -(q[0] - p[0])]);
      quad(b, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [-n[0], 0, -n[1]]);
    });
  };
  /** A straight piece of wall (or anything long) from a to b, half-thickness t. */
  const bar = (mat, a, b, t, y0, y1, extend = 0) => {
    const d = norm(sub(b, a)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) + 2 * extend;
    prism(mat, footprint({ at: mul(add(a, b), 0.5), face: [-d[1], d[0]], w: l, d: 2 * t }), y0, y1);
  };
  const build = () => {
    const mesh = doc.createMesh("shell");
    for (const [name, b] of batches) {
      const c = COLOURS[name];
      const mat = doc.createMaterial(name).setBaseColorFactor(c).setRoughnessFactor(name === "glass" ? 0.05 : 0.85).setMetallicFactor(0);
      if (c[3] < 1) mat.setAlphaMode("BLEND").setDoubleSided(true);
      const acc = (type, arr, T) => doc.createAccessor().setType(type).setArray(new T(arr)).setBuffer(buffer);
      mesh.addPrimitive(doc.createPrimitive().setMaterial(mat)
        .setAttribute("POSITION", acc("VEC3", b.pos, Float32Array))
        .setAttribute("NORMAL", acc("VEC3", b.nor, Float32Array))
        .setIndices(acc("SCALAR", b.idx, Uint32Array)));
    }
    return mesh;
  };
  return { prism, bar, build };
}

/** The GLB bytes for one unit of a floor. */
export async function unitModel(u) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(u.id);
  const s = shell(doc, buffer);

  s.prism("slab", u.outline, -0.25, -0.02);
  for (const r of u.rooms) s.prism(FLOOR[r.kind] ?? "stone", r.poly, -0.02, 0);
  for (const b of u.balconies) {
    s.prism("stone", b.poly, -0.25, 0);
    b.rail.slice(1).forEach((q, i) => s.bar("glass", b.rail[i], q, 0.015, 0, 1.05));
  }
  for (const w of u.walls) s.bar(w.outer ? "facade" : "wall", w.a, w.b, w.t, 0, H, w.t);
  for (const g of u.glass) { s.bar("glass", g.a, g.b, 0.02, 0, H); s.bar("facade", g.a, g.b, 0.1, 0, 0.1); }
  for (const d of u.doors) s.bar("wall", add(d.at, mul(d.along, -d.w / 2)), add(d.at, mul(d.along, d.w / 2)), d.t ?? 0.05, 2.1, H);
  for (const b of u.boxes) s.prism(b.mat, footprint(b), b.y0, b.y1);

  // Turned so the façade faces −z, and centred.
  const c = centroid(u.outline), f = norm(u.face), turn = Math.PI - Math.atan2(f[0], f[1]);
  const root = doc.createNode(u.id).setRotation([0, Math.sin(turn / 2), 0, Math.cos(turn / 2)]);
  const inner = doc.createNode("plan").setTranslation([-c[0], 0, -c[1]]);
  root.addChild(inner);
  scene.addChild(root);
  inner.addChild(doc.createNode("shell").setMesh(s.build()));

  // Furniture: each model merged in once, then placed as many times as needed (shared meshes).
  const loaded = new Map();
  for (const it of u.items) {
    if (!loaded.has(it.key)) {
      const src = await io.read(await fetchModel(FURNITURE[it.key][0]));
      const map = mergeDocuments(doc, src);
      const srcScene = map.get(src.getRoot().getDefaultScene() ?? src.getRoot().listScenes()[0]);
      const proto = doc.createNode(it.key);
      for (const child of srcScene.listChildren()) proto.addChild(child);
      srcScene.dispose();
      const { min, max } = getBounds(proto);
      loaded.set(it.key, { proto, min, max, used: false });
    }
    const m = loaded.get(it.key);
    const node = m.used ? cloneNode(doc, m.proto) : m.proto;
    m.used = true;
    const k = FIT.has(it.key) ? it.w / (m.max[0] - m.min[0]) : 1;
    const face = norm(it.face), depth = (FURNITURE[it.key][2] ? m.max[0] - m.min[0] : m.max[2] - m.min[2]) * k;
    const at = it.wall ? add(it.at, mul(face, depth / 2 + 0.07)) : it.at;
    node.setTranslation([-((m.min[0] + m.max[0]) / 2) * k, -m.min[1] * k, -((m.min[2] + m.max[2]) / 2) * k]).setScale([k, k, k]);
    const yaw = Math.atan2(face[0], face[1]) + ((FURNITURE[it.key][2] ?? 0) * Math.PI) / 180;
    inner.addChild(doc.createNode(`${it.key}-at`).addChild(node).setTranslation([at[0], 0, at[1]]).setRotation([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]));
  }
  for (const sc of doc.getRoot().listScenes()) if (sc !== scene) sc.dispose();
  for (const b of doc.getRoot().listBuffers()) if (b !== buffer) { for (const a of doc.getRoot().listAccessors()) if (a.getBuffer() === b) a.setBuffer(buffer); b.dispose(); }
  // Quantized vertices (KHR_mesh_quantization): about half the size, and three.js reads it without a decoder.
  await doc.transform(dedup(), prune(), weld(), quantize(), textureCompress({ encoder: sharp, resize: [512, 512] }));
  return io.writeBinary(doc);
}

/** A copy of a node tree that shares its meshes. */
function cloneNode(doc, n) {
  const c = doc.createNode(n.getName()).setMesh(n.getMesh()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale());
  for (const k of n.listChildren()) c.addChild(cloneNode(doc, k));
  return c;
}
