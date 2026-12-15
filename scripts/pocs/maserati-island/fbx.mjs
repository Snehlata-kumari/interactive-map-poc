/**
 * An FBX model (with its texture images beside it) → a compact GLB, no Blender:
 *   node scripts/pocs/maserati-island/fbx.mjs "<model.fbx>" [out.glb]  (default: the units' 3D model)
 * headless Chrome loads it with three.js's FBXLoader and writes it out with
 * GLTFExporter, then gltf-transform welds, quantizes and shrinks the textures
 * (as model.mjs does), so ModelView shows it like the drawn dollhouses.
 *   import { fbxToGlb } from "./fbx.mjs"; await fbxToGlb({ fbx, out });
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize, textureCompress, weld } from "@gltf-transform/functions";

const sharp = createRequire(import.meta.url)("sharp");
const THREE = path.resolve(import.meta.dirname, "../../../node_modules/three");

const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import * as T from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
const send = (body, kind) => fetch("/" + kind, { method: "POST", body });
try {
  // Wait for the textures too: the loader returns before their images arrive.
  const manager = new T.LoadingManager();
  const loaded = new Promise((ok) => (manager.onLoad = ok));
  const scene = await new FBXLoader(manager).setResourcePath("/model/").loadAsync("/model/model.fbx");
  await loaded;
  scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) if (m.map && !m.map.image) m.map = null; });
  // Baked ("complete map") textures are laid out on the mesh's last UV set (the
  // one made for the bake), not the first: map with that one.
  const sets = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, uvs = Object.keys(g.attributes).filter((k) => k === "uv" || /^uv[0-9]+$/.test(k)).sort();
    sets.push(o.name + ":" + uvs.join(","));
    const last = uvs.at(-1);
    if (last && last !== "uv") g.setAttribute("uv", g.attributes[last]);
    for (const k of uvs) if (k !== "uv") g.deleteAttribute(k);
  });
  await send(sets.join(" "), "log");
  // Baked renders: show the texture as lit, not shaded again.
  scene.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) { m.color?.set(0xffffff); if ("shininess" in m) m.shininess = 0; } });
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 4096 });
  await send(glb, "done");
} catch (e) { await send(String(e?.stack ?? e), "fail"); }
</script>`;

const TYPES = { ".js": "text/javascript", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".fbx": "application/octet-stream" };

/** @param {{ fbx: string, out: string, textureSize?: number, chrome?: string }} o */
export async function fbxToGlb({ fbx, out, textureSize = 1024, chrome = "google-chrome" }) {
  const dir = path.dirname(fbx);
  let finish, result, failure;
  const finished = new Promise((ok) => (finish = ok));
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    if (req.method === "POST") {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => { res.end(); if (url === "/log") return console.log("  uv sets:", Buffer.concat(chunks).toString()); if (url === "/done") result = Buffer.concat(chunks); else failure = Buffer.concat(chunks).toString(); finish(); });
      return;
    }
    let file;
    if (url === "/") return res.end(PAGE);
    if (url === "/model/model.fbx") file = fbx;
    else if (url.startsWith("/model/")) file = path.join(dir, path.basename(url));
    else if (url.startsWith("/three/")) file = path.join(THREE, path.normalize(url.slice(7)));
    if (process.env.FBX_DEBUG) console.log(req.method, url);
    if (!file || !fs.existsSync(file) || (file.startsWith(THREE) === false && path.dirname(file) !== dir && file !== fbx)) { res.statusCode = 404; return res.end(); }
    res.setHeader("content-type", TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream");
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "fbx-chrome-"));
  const proc = spawn(chrome, ["--headless=new", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
  const timeout = setTimeout(() => { failure = "timed out"; finish(); }, 300_000);
  await finished;
  clearTimeout(timeout);
  proc.kill();
  server.close();
  await new Promise((ok) => setTimeout(ok, 500));
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  if (failure) throw new Error(`FBX conversion failed: ${failure}`);

  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(result));
  await doc.transform(dedup(), prune(), weld(), quantize(), textureCompress({ encoder: sharp, targetFormat: "jpeg", resize: [textureSize, textureSize], quality: 85 }));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await io.writeBinary(doc));
  return doc;
}

// node scripts/pocs/maserati-island/fbx.mjs <model.fbx> [out.glb]: the textures beside the FBX.
if (import.meta.url === `file://${process.argv[1]}`) {
  const [fbx, out = path.resolve(import.meta.dirname, "../../../public/projects/maserati-island/models/floor-plan-3d.glb")] = process.argv.slice(2);
  if (!fbx) { console.error("usage: node scripts/pocs/maserati-island/fbx.mjs <model.fbx> [out.glb]"); process.exit(1); }
  await fbxToGlb({ fbx, out });
  console.log(`✔ ${path.relative(process.cwd(), out)} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
}
