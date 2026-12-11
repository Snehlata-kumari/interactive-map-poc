#!/usr/bin/env node
/**
 * Assets for the POCs, from each data/pocs/<slug>/project.json:
 *
 *   npm run poc:assets                 # all POCs
 *   npm run poc:assets -- maserati-island
 *
 * 1. Lists every file the project uses (scene images, Day/Night views, card
 *    images, galleries, media, pins, brochure).
 * 2. Draws a placeholder for each missing image (art.mjs) and a one-page PDF
 *    for a missing PDF. Videos stay missing (the viewer shows their poster).
 *    A real file dropped in at the same path is never overwritten: the
 *    placeholders written are recorded (with their byte size) in
 *    data/pocs/<slug>/placeholders.json.
 * 3. Writes the checklist for the stakeholders: docs/pocs/<slug>/assets.csv,
 *    ASSETS.md and the data-request workbook (datasheet.mjs).
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { kindOf, placeholderSvg, sizeOf } from "./art.mjs";
import { writeDatasheet } from "./datasheet.mjs";
import { POC_SLUGS } from "./slugs.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const slugs = process.argv.slice(2).filter((a) => !a.startsWith("-"));

const SPEC = {
  map: "Location map or satellite view of the city, ≥ 3840×2160, same framing as the placeholder (pins are placed in % of the image).",
  aerial: "Masterplan aerial render, ≥ 3840×2160. Building outlines are redrawn on it in the SVG editor.",
  elevation: "Building render facing the façade, ≥ 3840×2160. Floors / units are traced on it in the SVG editor.",
  floorplan: "Typical floor plan (CAD export or 2D render), ≥ 3000 px wide, light background.",
  plan: "Unit plan for this type: 2D render with furniture and room sizes, ≥ 2400 px wide.",
  tour: "360° equirectangular panorama, 2:1, ≥ 6000×3000 (or a hosted tour link, e.g. Matterport / Kuula).",
  thumb: "Square photo of the amenity for its map pin, 512×512.",
  photo: "Photo or render, landscape, ≥ 1920×1080.",
  video: "MP4 (H.264), 1080p or better, ideally ≤ 60 s.",
  audio: "MP3, a seamless loop of ambient sound, 30 s – 3 min.",
  pdf: "PDF.",
};

/** Every asset path → what uses it (and the scene, for scene images). */
function collect(project) {
  const assets = new Map();
  const add = (src, usedBy, scene) => {
    if (!src || /^https?:/.test(src)) return;
    const a = assets.get(src) ?? { path: src, usedBy: new Set(), scene };
    a.usedBy.add(usedBy);
    assets.set(src, a);
  };
  const info = (i, where) => {
    if (!i) return;
    add(i.image, `${where} card`);
    for (const g of i.gallery ?? []) add(g, `${where} photos`);
    for (const m of i.media ?? []) { add(m.src, `${where}: ${m.label ?? m.type}`); add(m.poster, `${where}: ${m.label ?? m.type} poster`); }
  };
  for (const s of project.scenes ?? []) {
    add(s.image, `scene "${s.title}"`, s);
    add(s.video, `scene "${s.title}" video`, s);
    add(s.orbit?.video, `scene "${s.title}" 360° video`);
    add(s.audio, `scene "${s.title}" sound`);
    for (const v of s.views ?? []) add(v.image, `scene "${s.title}" – ${v.label}`, s);
    for (const h of s.hotspots ?? []) info(h.info, `${s.title} / ${h.label ?? h.id}`);
    for (const m of s.markers ?? []) { add(m.icon, `${s.title} / ${m.label} pin`); info(m.info, `${s.title} / ${m.label}`); }
  }
  for (const m of project.gallery ?? []) { add(m.src, `project gallery: ${m.label ?? m.type}`); add(m.poster, `project gallery: ${m.label} poster`); }
  add(project.about?.brochure, "brochure");
  return [...assets.values()];
}

const typeOf = (p) => (/\.mp4$|\.webm$/i.test(p) ? "video" : /\.mp3$|\.m4a$/i.test(p) ? "audio" : /\.pdf$/i.test(p) ? "pdf" : kindOf(p));

/** A one-page PDF saying what belongs here. */
function placeholderPdf(text) {
  const t = text.replace(/[()\\]/g, "");
  const stream = `BT /F1 20 Tf 60 760 Td (${t}) Tj 0 -30 Td /F1 12 Tf (Placeholder - to be supplied) Tj ET`;
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function run(slug) {
  const file = path.join(ROOT, "data", "pocs", slug, "project.json");
  if (!fs.existsSync(file)) return console.warn(`⚠ ${slug}: no project.json yet (run npm run poc:seed)`);
  const project = JSON.parse(fs.readFileSync(file, "utf8"));
  const ledgerFile = path.join(ROOT, "data", "pocs", slug, "placeholders.json");
  const ledger = fs.existsSync(ledgerFile) ? JSON.parse(fs.readFileSync(ledgerFile, "utf8")) : {};
  const assets = collect(project);
  let made = 0;

  for (const a of assets) {
    const out = path.join(ROOT, "public", a.path);
    a.type = typeOf(a.path);
    a.spec = SPEC[a.type];
    a.size = a.scene?.size ?? (["video", "audio", "pdf"].includes(a.type) ? null : sizeOf(a.type, a.path));
    if (fs.existsSync(out)) {
      a.status = ledger[a.path] === fs.statSync(out).size ? "placeholder" : "supplied";
      continue;
    }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (a.type === "video" || a.type === "audio") { a.status = "missing"; continue; }
    if (a.type === "pdf") fs.writeFileSync(out, placeholderPdf(`${project.name} - ${path.basename(a.path)}`));
    else await sharp(Buffer.from(placeholderSvg({ path: a.path, size: a.size, scene: a.scene, brand: project.theme?.brand }))).webp({ quality: 80 }).toFile(out);
    ledger[a.path] = fs.statSync(out).size;
    a.status = "placeholder";
    made++;
  }
  // Forget placeholders that were replaced by real files.
  for (const p of Object.keys(ledger)) if (assets.find((a) => a.path === p)?.status !== "placeholder") delete ledger[p];
  fs.writeFileSync(ledgerFile, JSON.stringify(ledger, null, 1) + "\n");

  const docs = path.join(ROOT, "docs", "pocs", slug);
  fs.mkdirSync(docs, { recursive: true });
  const rows = assets.map((a) => ({ file: `public${a.path}`, folder: a.path.split("/").at(-2), type: a.type, size: a.size ? `${a.size[0]}×${a.size[1]}` : "", status: a.status, usedBy: [...a.usedBy].slice(0, 3).join("; ") + (a.usedBy.size > 3 ? ` (+${a.usedBy.size - 3} more)` : ""), spec: a.spec }));
  const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
  fs.writeFileSync(path.join(docs, "assets.csv"), ["file,folder,type,placeholder size,status,used by,what to supply", ...rows.map((r) => [r.file, r.folder, r.type, r.size, r.status, r.usedBy, r.spec].map(csv).join(","))].join("\n") + "\n");
  fs.writeFileSync(path.join(docs, "ASSETS.md"), assetsMd(project, slug, rows));
  await writeDatasheet({ slug, project, assets: rows, outDir: docs });

  const count = (s) => rows.filter((r) => r.status === s).length;
  console.log(`✔ ${slug}: ${rows.length} assets (${count("supplied")} supplied, ${count("placeholder")} placeholders${made ? `, ${made} new` : ""}, ${count("missing")} missing) → docs/pocs/${slug}/`);
}

function assetsMd(project, slug, rows) {
  const folders = [...new Set(rows.map((r) => r.folder))];
  return `# ${project.name}: assets to collect

Generated by \`npm run poc:assets\` from \`data/pocs/${slug}/project.json\`. Every file below is already used by the POC.
Until the real file arrives, a placeholder is shown (or, for videos, the poster).

**To deliver a file:** save it at exactly the path shown (same name, \`.webp\` preferred; convert JPG/PNG with any
tool or ask Claude), then run \`npm run poc:assets -- ${slug}\` again: its status turns to *supplied*.
If the new image has a different framing, redraw its shapes in the SVG editor.

Full list with what uses each file: [assets.csv](assets.csv). Data to ask for: [data-request.xlsx](data-request.xlsx).

| Folder | Files | Supplied | What to supply |
|---|---|---|---|
${folders.map((f) => { const r = rows.filter((x) => x.folder === f); return `| \`${f}/\` | ${r.length} | ${r.filter((x) => x.status === "supplied").length} | ${r[0].spec} |`; }).join("\n")}
`;
}

for (const slug of slugs.length ? slugs : POC_SLUGS) await run(slug);
