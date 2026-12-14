/**
 * A unit type's cutsheet: one A4 page (title, plan, areas, features), written
 * as HTML and printed to PDF by headless Chrome (no PDF library).
 *
 *   await printCutsheets([{ out, title, subtitle, plan, rows, features }], { chrome })
 *
 * `plan` is an image file (embedded as a data URI); `rows` are [label, value].
 */
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const run = promisify(execFile);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function html({ title, subtitle, plan, rows, features, footer }) {
  const png = await sharp(plan).png().toBuffer();
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} cutsheet</title><style>
@page { size: A4; margin: 14mm }
body { font: 11pt/1.45 "Helvetica Neue", Arial, sans-serif; color: #0f172a; margin: 0 }
.eyebrow { font-size: 8pt; letter-spacing: .16em; text-transform: uppercase; color: #64748b; margin: 0 }
h1 { font-size: 24pt; margin: 2mm 0 1mm; letter-spacing: -.01em }
.sub { color: #475569; margin: 0 0 6mm }
.plan { border: 1px solid #e2e8f0; border-radius: 4mm; padding: 4mm; text-align: center; margin-bottom: 6mm }
.plan img { max-width: 100%; max-height: 110mm }
.cols { display: flex; gap: 8mm }
.cols > div { flex: 1 }
table { width: 100%; border-collapse: collapse }
td { padding: 1.6mm 0; border-bottom: 1px solid #e2e8f0 }
td + td { text-align: right; font-weight: 600 }
ul { margin: 0; padding-left: 5mm }
li { margin: 1mm 0 }
footer { margin-top: 8mm; font-size: 8pt; color: #94a3b8 }
</style></head><body>
<p class="eyebrow">Cutsheet</p>
<h1>${esc(title)}</h1>
<p class="sub">${esc(subtitle)}</p>
<div class="plan"><img src="data:image/png;base64,${png.toString("base64")}" alt=""></div>
<div class="cols">
  <div><p class="eyebrow">Areas &amp; specification</p><table>${rows.map(([l, v]) => `<tr><td>${esc(l)}</td><td>${esc(v)}</td></tr>`).join("")}</table></div>
  <div><p class="eyebrow">Features</p><ul>${features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>
</div>
<footer>${esc(footer)}</footer>
</body></html>`;
}

export async function printCutsheets(jobs, { chrome = "google-chrome" } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cb-cutsheet-"));
  try {
    for (const [i, job] of jobs.entries()) {
      const file = path.join(dir, `${i}.html`);
      fs.writeFileSync(file, await html(job));
      await run(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--user-data-dir=${path.join(dir, "profile")}`, `--print-to-pdf=${job.out}`, `file://${file}`], { timeout: 60_000 });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
