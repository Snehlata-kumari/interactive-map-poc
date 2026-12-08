#!/usr/bin/env node
/**
 * Writes each POC's demo project: data/pocs/<slug>/project.json, from
 * scripts/pocs/specs/<slug>.mjs (fictional inventory on placeholder
 * geometry, built on the facts read from the reference experience).
 *
 *   npm run poc:seed                      # every POC that has no project.json yet
 *   npm run poc:seed -- verdes-by-haven --force   # rebuild one (overwrites!)
 *
 * It's a starting point: once a POC is edited by hand or gets real data, don't
 * re-seed it (an existing file is skipped unless --force; the old one is
 * kept as project.previous.json). Then run npm run poc:assets.
 */
import fs from "node:fs";
import path from "node:path";
import { POC_SLUGS } from "./slugs.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const force = process.argv.includes("--force");
const slugs = process.argv.slice(2).filter((a) => !a.startsWith("-"));

for (const slug of slugs.length ? slugs : POC_SLUGS) {
  if (!POC_SLUGS.includes(slug)) {
    console.error(`✖ Unknown POC "${slug}" (one of: ${POC_SLUGS.join(", ")})`);
    process.exitCode = 1;
    continue;
  }
  const dir = path.join(ROOT, "data", "pocs", slug);
  const file = path.join(dir, "project.json");
  if (fs.existsSync(file) && !force) {
    console.log(`• ${slug}: project.json exists, skipped (add --force to rebuild it)`);
    continue;
  }
  if (!fs.existsSync(path.join(import.meta.dirname, "specs", `${slug}.mjs`))) {
    console.log(`• ${slug}: built by its own script, not seeded (see scripts/pocs/lumen-ridge/build.mjs)`);
    continue;
  }
  const { default: build } = await import(`./specs/${slug}.mjs`);
  const project = build();
  fs.mkdirSync(dir, { recursive: true });
  if (fs.existsSync(file)) fs.copyFileSync(file, path.join(dir, "project.previous.json"));
  fs.writeFileSync(file, JSON.stringify(project, null, 1) + "\n");
  const n = (k) => project.scenes.reduce((a, s) => a + (s[k]?.length ?? 0), 0);
  console.log(`✔ ${slug}: ${project.scenes.length} scenes, ${n("hotspots")} hotspots, ${n("markers")} markers → data/pocs/${slug}/project.json`);
}
