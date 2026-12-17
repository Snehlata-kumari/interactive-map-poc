#!/usr/bin/env node
/**
 * A copy of this site for a client: the viewer and the one project it shows
 * (data/project.json, from the editor: npm run project:pull), without the
 * showcase POCs, their media and tools (client-package.json lists what is
 * left out). Only the files the project uses are copied from public/.
 *
 *   npm run client:package -- --out ../client-site
 *
 * Refuses an empty or invalid project, a non-empty --out folder, and a kept
 * file that imports something left out. Then: cd <out> && npm ci && npm run build.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const at = args.indexOf("--out");
if (at < 0 || !args[at + 1]) {
  console.error("Usage: npm run client:package -- --out <folder>");
  process.exit(2);
}
const OUT = path.resolve(args[at + 1]);
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exit(1);
};

if (OUT === ROOT || OUT.startsWith(ROOT + path.sep)) fail("--out must be outside this repo");
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) fail(`${OUT} is not empty`);

// The project: there, and valid against the contract.
const project = JSON.parse(fs.readFileSync(path.join(ROOT, "data/project.json"), "utf8"));
if (!project.scenes?.length) fail("data/project.json has no scenes: npm run project:pull -- <name> first");
try {
  execFileSync(process.execPath, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "scripts/contract-check.mts", "data/project.json"], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
} catch (error) {
  fail(`data/project.json fails the contract check:\n${error.stdout?.toString() ?? error.message}`);
}

// Files: the repo's tracked files, less the showcase.
const { exclude } = JSON.parse(fs.readFileSync(path.join(ROOT, "client-package.json"), "utf8"));
const excluded = (f) => exclude.some((e) => f === e || f.startsWith(`${e}/`));
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT }).toString().split("\0").filter(Boolean);
const kept = tracked.filter((f) => !excluded(f) && fs.existsSync(path.join(ROOT, f)));

// A kept source file must not import a left-out one.
const leftOut = exclude.filter((e) => !e.includes(".") || /\.(ts|tsx|mjs)$/.test(e)).map((e) => e.replace(/\.(ts|tsx|mjs)$/, ""));
const broken = [];
for (const f of kept.filter((f) => /\.(ts|tsx|mts|mjs)$/.test(f))) {
  const text = fs.readFileSync(path.join(ROOT, f), "utf8");
  for (const m of text.matchAll(/(?:from\s+|import\()\s*["'](@\/|\.{1,2}\/)([^"']+)["']/g)) {
    const target = m[1] === "@/" ? m[2] : path.relative(ROOT, path.resolve(ROOT, path.dirname(f), m[1] + m[2]));
    const bare = target.replace(/\.(ts|tsx|mjs|json)$/, "");
    if (leftOut.some((e) => bare === e || bare.startsWith(`${e}/`))) broken.push(`${f} imports ${m[1]}${m[2]}`);
  }
}
if (broken.length) fail(`kept files import left-out ones:\n  ${broken.join("\n  ")}`);

// The project's own files in public/.
const used = new Set();
const walk = (n) => {
  if (typeof n === "string") {
    if (/^\/[^/]/.test(n) && /\.[a-z0-9]{2,5}$/i.test(n) && !n.includes("..")) used.add(n.slice(1));
  } else if (Array.isArray(n)) n.forEach(walk);
  else if (n && typeof n === "object") Object.values(n).forEach(walk);
};
walk(project);
for (const a of Object.values(project.assets ?? {})) if (a?.path?.startsWith("/")) used.add(a.path.slice(1));
const media = [...used].map((f) => `public/${f}`).filter((f) => fs.existsSync(path.join(ROOT, f)));
const missing = [...used].filter((f) => !fs.existsSync(path.join(ROOT, "public", f)));

let bytes = 0;
for (const f of [...kept, ...media]) {
  const to = path.join(OUT, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, f), to);
  bytes += fs.statSync(to).size;
}
// npm scripts that run a left-out file go too (poc:seed, client:package…).
const pkgFile = path.join(OUT, "package.json");
const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
const dropped = Object.keys(pkg.scripts ?? {}).filter((k) => exclude.some((e) => new RegExp(`(^|[\\s/.])${e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\b|/|$)`).test(pkg.scripts[k])));
for (const k of dropped) delete pkg.scripts[k];
fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + "\n");

console.log(`✔ ${OUT}: "${project.name}" (${project.scenes.length} scenes), ${kept.length} files + ${media.length} of the project's media, ${(bytes / 1048576).toFixed(1)} MB`);
console.log(`  left out: ${exclude.join(", ")}${dropped.length ? `; npm scripts ${dropped.join(", ")}` : ""}`);
if (missing.length) {
  console.log(`  ⚠ ${missing.length} file${missing.length > 1 ? "s" : ""} the project uses ${missing.length > 1 ? "are" : "is"} not in public/ (npm run project:pull copies them):`);
  for (const f of missing.slice(0, 20)) console.log(`    /${f}`);
}
console.log(`  next: cd ${path.relative(process.cwd(), OUT) || "."} && npm ci && npm run build`);
