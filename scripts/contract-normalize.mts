/**
 * Copied media → shared resources:
 *   npm run contract:normalize -- <project.json> [--by type,bedrooms] [--out <file>]
 *
 * Splits every media list (hotspot / marker info.media, details.tour) into
 * blocks by label ("Unit plan", "Photos · 1…4", "Enter VR · …"); a block that
 * appears more than once becomes a resource, and the list keeps a
 * `{ use: slot }` placeholder in its place. Each slot gets one project-wide
 * default (`use`); with --by, also rules on the one listed key that explains
 * the most (e.g. the tour by `type`). The rest get per-hotspot `use`. Only
 * keys you name are used: a rule on price or status would change a unit's
 * media when its price or status changes.
 *
 * Proves itself before writing: the output must validate and resolve
 * (contract/resolve.ts) back to exactly the input. Without --out it only
 * reports. It never overwrites its input.
 */
import fs from "node:fs";
import path from "node:path";
import {
  migrate,
  resolveProject,
  validateProject,
  type ContractMedia,
  type ContractMediaEntry,
  type ContractProject,
  type ContractResource,
  type ContractResourceRule,
  type ContractResourceUse,
} from "../contract/index.ts";

const args = process.argv.slice(2);
const option = (name: string) => {
  const at = args.indexOf(name);
  return at >= 0 ? (args[at + 1] ?? "") : undefined;
};
const out = option("--out");
const by = option("--by")?.split(",").filter(Boolean) ?? [];
const file = args.find((a, i) => !a.startsWith("--") && !["--out", "--by"].includes(args[i - 1]));
if (!file || out === "" || option("--by") === "") {
  console.error("Usage: npm run contract:normalize -- <project.json> [--by type,bedrooms] [--out <file>]");
  process.exit(2);
}
if (out && path.resolve(out) === path.resolve(file)) {
  console.error("--out must be a new file, not the input.");
  process.exit(2);
}

const text = fs.readFileSync(file, "utf8");
const input: unknown = JSON.parse(text);
/** The input's own indentation (the build scripts write 1 space), kept on output. */
const indent = /^\{\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
const before = validateProject(input).filter((i) => i.severity === "error");
if (before.length) {
  console.error(`${file} has ${before.length} contract error(s); run npm run contract:check first.`);
  process.exit(1);
}
const original = migrate(input) as ContractProject;
for (const k of by)
  if (!original.categories?.[k] && !original.values?.[k]) {
    console.error(`--by ${k}: not a category or value of this project.`);
    process.exit(2);
  }
if (original.resources || original.use) {
  console.error(`${file} already has resources; normalizing twice is not supported.`);
  process.exit(1);
}
const project: ContractProject = structuredClone(original);

// ── 1. Blocks ──────────────────────────────────────────────────────────────

const kebab = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "media";
const blockName = (m: ContractMedia) => (m.label ?? m.type).split(" · ")[0];

interface Data {
  categories?: Record<string, string>;
  values?: Record<string, number>;
}
interface Place {
  list: ContractMediaEntry[];
  at: number;
  items: ContractMedia[];
  slot: string;
  data: Data;
  /** The hotspot's `use`, created on demand; undefined for markers / scenes. */
  owner?: { use?: ContractResourceUse };
}
const places: Place[] = [];

function split(list: ContractMediaEntry[] | undefined, data: Data, owner?: Place["owner"]) {
  if (!list) return;
  const used = new Map<string, number>();
  let i = 0;
  while (i < list.length) {
    const first = list[i];
    if ("use" in first) return; // already a slot (not expected in a v0 file)
    const name = blockName(first);
    let j = i + 1;
    while (j < list.length && !("use" in list[j]) && blockName(list[j] as ContractMedia) === name) j++;
    const base = kebab(name);
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    places.push({ list, at: i, items: list.slice(i, j) as ContractMedia[], slot: n > 1 ? `${base}-${n}` : base, data, owner });
    i = j;
  }
}

for (const s of project.scenes) {
  split(s.details?.tour, {});
  for (const h of s.hotspots ?? []) {
    split(h.info?.media, h, h);
    split(h.info?.details?.tour, h, h);
  }
  for (const m of s.markers ?? []) {
    split(m.info?.media, {});
    split(m.info?.details?.tour, {});
  }
}

// ── 2. Resources: blocks seen more than once, per slot ─────────────────────

const resources: Record<string, ContractResource> = {};
const byContent = new Map<string, string>(); // slot + JSON → resource id
const counts = new Map<string, number>();
const key = (p: Place) => `${p.slot}\n${JSON.stringify(p.items)}`;
for (const p of places) counts.set(key(p), (counts.get(key(p)) ?? 0) + 1);
const perSlot = new Map<string, number>();
const shared = places.filter((p) => (counts.get(key(p)) ?? 0) > 1 && p.owner !== undefined);
for (const p of shared) {
  if (byContent.has(key(p))) continue;
  const n = (perSlot.get(p.slot) ?? 0) + 1;
  perSlot.set(p.slot, n);
  const id = `${p.slot}-${n}`;
  byContent.set(key(p), id);
  resources[id] = { kind: p.slot, label: `${blockName(p.items[0])} ${n}`, scope: "project", items: p.items };
}

// ── 3. Assignments: project rules on the best key, hotspot use for the rest ─

type Value = string | number;
const mostCommon = <T,>(xs: T[]) => {
  const c = new Map<T, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1])[0][0];
};
const lookup = (d: Data, k: string): Value | undefined => d.categories?.[k] ?? d.values?.[k];

const projectUse: ContractResourceUse = {};
for (const slot of new Set(shared.map((p) => p.slot))) {
  const here = shared.filter((p) => p.slot === slot).map((p) => ({ p, r: byContent.get(key(p))! }));
  const fallback = mostCommon(here.map((x) => x.r));
  // Candidate: no key (one resource for all), or one --by key → rules per value.
  let best = { rules: [{ resource: fallback }] as ContractResourceRule[], misses: here.filter((x) => x.r !== fallback) };
  for (const k of by) {
    const groups = new Map<Value, string[]>();
    for (const { p, r } of here) {
      const v = lookup(p.data, k);
      if (v !== undefined) groups.set(v, [...(groups.get(v) ?? []), r]);
    }
    const rules: ContractResourceRule[] = [{ resource: fallback }];
    const chosen = new Map<Value, string>();
    for (const [v, rs] of groups) {
      const r = mostCommon(rs);
      chosen.set(v, r);
      if (r !== fallback) rules.push({ when: { [k]: v }, resource: r });
    }
    const misses = here.filter(({ p, r }) => {
      const v = lookup(p.data, k);
      return (v === undefined ? fallback : chosen.get(v)) !== r;
    });
    if (rules.length + misses.length < best.rules.length + best.misses.length) best = { rules, misses };
  }
  projectUse[slot] = best.rules.length === 1 ? best.rules[0].resource : best.rules;
  for (const { p, r } of best.misses) p.owner!.use = { ...p.owner!.use, [slot]: r };
}

// ── 4. Placeholders, last to first so positions stay valid ─────────────────

for (const p of [...shared].reverse()) p.list.splice(p.at, p.items.length, { use: p.slot });
project.resources = resources;
project.use = projectUse;

// ── 5. Proof ───────────────────────────────────────────────────────────────

/** Deep equality ignoring key order (resolve may reorder keys). */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b))
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const ka = Object.keys(a).filter((k) => (a as Record<string, unknown>)[k] !== undefined);
  const kb = Object.keys(b).filter((k) => (b as Record<string, unknown>)[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

const issues = validateProject(project).filter((i) => i.severity === "error");
const lossless = same(resolveProject(project), original);
const size = (x: unknown) => Buffer.byteLength(JSON.stringify(x, null, indent));
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
const items = places.reduce((n, p) => n + p.items.length, 0);
const kept = items - shared.reduce((n, p) => n + p.items.length, 0) + Object.values(resources).reduce((n, r) => n + r.items.length, 0);

console.log(file);
console.log(`  media items      ${items} → ${kept} (${Object.keys(resources).length} resources in ${perSlot.size} slots)`);
for (const [slot, pick] of Object.entries(projectUse))
  console.log(`    ${slot.padEnd(14)} ${typeof pick === "string" ? `all → ${pick}` : `${pick.length} rules on ${[...new Set(pick.flatMap((r) => Object.keys(r.when ?? {})))].join(", ") || "-"}`}`);
const overrides = new Set(shared.flatMap((p) => (p.owner?.use ? [p.owner.use] : [])));
console.log(`  per-hotspot use  ${[...overrides].reduce((n, u) => n + Object.keys(u).length, 0)} assignments on ${overrides.size} hotspots`);
console.log(`  size             ${kb(size(original))} → ${kb(size(project))}`);
console.log(`  valid            ${issues.length ? `no, ${issues.length} error(s)` : "yes"}`);
console.log(`  lossless         ${lossless ? "yes (resolves back to the input exactly)" : "NO"}`);
for (const i of issues.slice(0, 10)) console.log(`    ${i.path}: ${i.message}`);

if (!lossless || issues.length) {
  console.error("Not written: the result must validate and resolve back to the input.");
  process.exit(1);
}
if (out) {
  fs.writeFileSync(out, JSON.stringify(project, null, indent) + "\n");
  console.log(`  written          ${out}`);
}
