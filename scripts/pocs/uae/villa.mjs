#!/usr/bin/env node
/**
 * The UAE POC's 6-bedroom villa: draws its plan (villa-plan.mjs, an original
 * indicative layout, in place of the developer's plan) and prints its
 * cutsheet, then points data/pocs/uae/project.json at them.
 *
 *   node scripts/pocs/uae/villa.mjs
 *
 * Writes public/projects/uae/plans/villa-6bed-<hash>.webp (named by content,
 * so a redrawn plan never shows from a cache) and
 * public/projects/uae/villa/cutsheet-<plot>.pdf; patches the `villa-6bed`
 * scene's details (plan) and the `plan-villa-6bed` scene (image, floor outlines).
 */
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { villaPlan } from "./villa-plan.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const PUB = path.join(ROOT, "public");
const JSON_FILE = path.join(ROOT, "data/pocs/uae/project.json");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (n) => (typeof n === "number" ? n.toLocaleString("en-US") : n);

const project = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
const villa = project.scenes.find((s) => s.id === "villa-6bed");
const planScene = project.scenes.find((s) => s.id === "plan-villa-6bed");
const d = villa.details;

// ---- the plan --------------------------------------------------------------------
const { svg, size, floors } = villaPlan();
const webp = await sharp(Buffer.from(svg)).webp({ quality: 90 }).toBuffer();
const planUrl = `/projects/uae/plans/villa-6bed-${crypto.createHash("sha1").update(webp).digest("hex").slice(0, 8)}.webp`;
for (const old of [d.plan, planScene.image]) if (old && old !== planUrl) fs.rmSync(path.join(PUB, old), { force: true });
fs.writeFileSync(path.join(PUB, planUrl), webp);

d.plan = planUrl;
Object.assign(planScene, { image: planUrl, size });
const ids = ["ground-floor", "first-floor"];
planScene.hotspots = floors.map((f, i) => ({ ...(planScene.hotspots?.find((h) => h.id === ids[i]) ?? { id: ids[i] }), label: f.title, points: f.box }));

// ---- the cutsheet (two A4 landscape pages, printed by headless Chrome) -----------------
const stat = (label) => d.stats?.find((s) => s.label === label);
const spec = (label) => d.specs?.find((s) => s.label === label)?.value;
const area = (s) => (s ? `${fmt(s.value)} m²` : "—");
const plot = [
  ["Plot number", d.title], ["Status", spec("Status")], ["Typology", spec("Typology")], ["Façade", spec("Façade")],
  ["Plot area", area(stat("Plot area"))], ["GFA", area(stat("GFA"))], ["Allowed expansion", spec("Allowed expansion")],
  ["Parking", stat("Parking")?.value], ["Price", stat("Price") ? `AED ${fmt(stat("Price").value)}` : "—"],
];
const table = (rows) => `<table>${rows.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${esc(v ?? "—")}</td></tr>`).join("")}</table>`;
const dataUri = async (file, width) => `data:image/jpeg;base64,${(await sharp(file).resize(width).jpeg({ quality: 82 }).toBuffer()).toString("base64")}`;
const loc = (label) => d.location?.find((l) => l.label === label)?.value ?? "";

const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(d.title)} cutsheet</title><style>
@page { size: A4 landscape; margin: 12mm }
body { font: 9.5pt/1.4 "Helvetica Neue", Arial, sans-serif; color: #0f172a; margin: 0 }
h1 { font-size: 20pt; margin: 0; display: flex; align-items: center; gap: 3mm }
.badge { font-size: 6.5pt; font-weight: 700; letter-spacing: .08em; background: #fde68a; color: #92400e; border-radius: 99px; padding: 1mm 2.5mm }
.sub { color: #64748b; margin: 1mm 0 5mm }
.cols { display: flex; gap: 7mm }
.photo { flex: 1.1 } .photo img { width: 100%; border-radius: 2mm }
.facts { flex: 1 }
.eyebrow { font-size: 7pt; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #64748b; margin: 0 0 1.5mm }
table { width: 100%; border-collapse: collapse; margin-bottom: 4mm }
td { padding: 1.4mm 0; border-bottom: 1px solid #e2e8f0; color: #64748b } td + td { text-align: right; font-weight: 600; color: #0f172a }
.page2 { break-before: page }
.plan { border: 1px solid #e2e8f0; border-radius: 2mm; padding: 2mm; text-align: center } .plan img { max-width: 100%; max-height: 150mm }
footer { margin-top: 4mm; font-size: 7.5pt; color: #94a3b8 }
</style></head><body>
<h1>${esc(d.title)} <span class="badge">SAMPLE DATA</span></h1>
<p class="sub">Plot cutsheet · ${esc(spec("Typology"))} · Façade ${esc(spec("Façade"))} · Cluster ${esc(loc("Cluster"))}, ${esc(loc("Zone"))}, Al Ain</p>
<div class="cols">
  <div class="photo"><img src="${await dataUri(path.join(PUB, d.image), 1400)}" alt=""></div>
  <div class="facts"><p class="eyebrow">Plot</p>${table(plot)}<p class="eyebrow">Location</p>${table((d.location ?? []).map((l) => [l.label, l.value]))}</div>
</div>
<div class="page2">
  <p class="eyebrow">Floor plan · Ground and first floor</p>
  <div class="plan"><img src="${await dataUri(Buffer.from(svg), 2000)}" alt=""></div>
  <footer>Sample cutsheet for the interactive-map POC. Indicative layout drawn for this demo; figures and price are placeholders, not an offer.</footer>
</div>
</body></html>`;

const cutsheet = d.cutsheet ?? `/projects/uae/villa/cutsheet-${d.title.toLowerCase()}.pdf`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "uae-cutsheet-"));
try {
  fs.writeFileSync(path.join(tmp, "c.html"), html);
  await promisify(execFile)("google-chrome", ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${path.join(tmp, "profile")}`, `--print-to-pdf=${path.join(PUB, cutsheet)}`, `file://${path.join(tmp, "c.html")}`], { timeout: 60_000 });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
d.cutsheet = cutsheet;

fs.writeFileSync(JSON_FILE, JSON.stringify(project, null, 1) + "\n");
console.log(`✔ plan ${planUrl}, cutsheet ${cutsheet}`);
