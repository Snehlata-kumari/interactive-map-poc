#!/usr/bin/env node
/**
 * The site's project (data/project.json) from the editor (interactive-map-editor),
 * where it is configured: fetched over HTTP, checked against the contract,
 * with the files it uses downloaded into public/ at the same paths.
 *
 *   npm run project:pull -- <name>                       # a project of the editor at http://localhost:3001
 *   npm run project:pull -- <name> --from https://editor.example.com
 *   npm run project:pull -- current                      # the project open in the editor
 *   npm run project:pull -- <name> --dry-run             # report only, write nothing
 *
 * <name> is one of the editor's GET /api/projects. A file already in public/
 * with the same bytes is left alone; a different one is replaced. Nothing is
 * written unless the project passes the contract check (errors listed).
 * No code is shared with the editor: only HTTP and the contract.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at >= 0 ? args.splice(at, 2)[1] : undefined;
};
const from = (option("--from") ?? process.env.EDITOR_URL ?? "http://localhost:3001").replace(/\/$/, "");
const dry = args.includes("--dry-run");
const name = args.find((a) => !a.startsWith("--"));
if (!name) {
  console.error("Usage: npm run project:pull -- <name> [--from <editor URL>] [--dry-run]");
  process.exit(2);
}

/** Root-relative paths of files ("/projects/x/a.webp"), in any string of the project. */
function filesOf(node, out = new Set()) {
  if (typeof node === "string") {
    if (/^\/[^/]/.test(node) && /\.[a-z0-9]{2,5}$/i.test(node) && !node.includes("..")) out.add(node);
  } else if (Array.isArray(node)) node.forEach((n) => filesOf(n, out));
  else if (node && typeof node === "object") Object.values(node).forEach((n) => filesOf(n, out));
  return out;
}

const url = `${from}/api/projects/${encodeURIComponent(name)}?format=contract`;
let res;
try {
  res = await fetch(url);
} catch {
  console.error(`✖ The editor isn't reachable at ${from} (start it, or pass --from)`);
  process.exit(1);
}
if (!res.ok) {
  console.error(`✖ The editor answered ${res.status} for ${url}${res.status === 404 ? ` (no project "${name}"; names: ${from}/api/projects)` : ""}`);
  process.exit(1);
}
const project = await res.json();

// The contract check (contract/ runs under Node's type stripping).
const { validateProject } = await import("../contract/validate.ts");
const issues = validateProject(project);
const errors = issues.filter((i) => i.severity === "error");
for (const i of issues.slice(0, 30)) console.log(`   ${i.severity === "error" ? "✖" : "⚠"} ${i.path}: ${i.message}`);
if (errors.length) {
  console.error(`✖ "${project.name}" has ${errors.length} contract error${errors.length > 1 ? "s" : ""}: fix them in the editor, nothing written`);
  process.exit(1);
}

// Files: asset paths and every root-relative file path.
const files = filesOf(project);
for (const a of Object.values(project.assets ?? {})) if (a?.path?.startsWith("/")) files.add(a.path);
let copied = 0, same = 0, bytes = 0;
const missing = [];
for (const file of [...files].sort()) {
  const target = path.join(PUBLIC, file);
  if (!target.startsWith(PUBLIC + path.sep)) continue;
  const r = await fetch(`${from}${file.split("/").map(encodeURIComponent).join("/")}`).catch(() => undefined);
  if (!r?.ok) {
    missing.push(file);
    continue;
  }
  const data = Buffer.from(await r.arrayBuffer());
  const hash = (b) => createHash("sha256").update(b).digest("hex");
  if (fs.existsSync(target) && hash(fs.readFileSync(target)) === hash(data)) {
    same++;
    continue;
  }
  copied++;
  bytes += data.length;
  if (dry) continue;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
}

// One-space indentation, like the POC files.
if (!dry) fs.writeFileSync(path.join(ROOT, "data", "project.json"), JSON.stringify(project, null, 1) + "\n");

console.log(`${dry ? "Would write" : "✔ Wrote"} data/project.json: "${project.name}", ${project.scenes.length} scenes${project.template ? `, template ${project.template.id} ${project.template.version}` : ""}`);
console.log(`  files: ${files.size} used — ${copied} ${dry ? "to copy" : "copied"} (${(bytes / 1048576).toFixed(1)} MB), ${same} already here${missing.length ? `, ${missing.length} not found on the editor:` : ""}`);
for (const f of missing.slice(0, 20)) console.log(`    ⚠ ${f}`);
if (!dry) console.log("  Restart or reload the site (npm run dev) to show it at /.");
