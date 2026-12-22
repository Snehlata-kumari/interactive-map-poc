/**
 * Makes the reference API's data from the POCs' own units, and connects those
 * POCs to the standard:
 *
 *   npm run reference:build
 *
 * Writes data/reference-api/<slug>.json (one unit per id) and each project's
 * `dataSource`. Statuses and prices edited in data/reference-api are kept.
 */
import fs from "node:fs";
import path from "node:path";
import { checkUnitsResponse, standardSource, UNIT_STATUSES, type ContractProject, type ContractUnitsSource, type UnitsApiUnit } from "../contract/index.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const STAMP = "2026-12-22T09:00:00Z";
/** What a POC needs beyond the standard's own field names. */
const POCS: Record<string, { currency: string; areaUnit: "sqm" | "sqft"; source?: (p: ContractProject) => ContractUnitsSource }> = {
  "coral-bay": { currency: "AED", areaUnit: "sqm" },
  "lumen-ridge": { currency: "USD", areaUnit: "sqm" },
  "maserati-island": { currency: "AED", areaUnit: "sqft" },
  "verdes-by-haven": { currency: "AED", areaUnit: "sqft" },
  uae: {
    currency: "AED", areaUnit: "sqm",
    // Villas and apartments in one project: each has fields the other hasn't.
    source: (p) => ({
      ...standardSource(p),
      fields: {
        status: { from: "status", map: { unreleased: "unassigned" } }, typology: { from: "attributes.typology" }, facade: { from: "attributes.facade" }, apartment: { from: "attributes.apartment" },
        area: { from: "areas.plot" }, gfa: { from: "areas.gfa" }, sellable: { from: "areas.interior" }, floor: { from: "location.floor" }, price: { from: "price", showWhen: { status: ["available"] } },
      },
    }),
  },
};
const read = (f: string) => JSON.parse(fs.readFileSync(f, "utf8"));

for (const [slug, poc] of Object.entries(POCS)) {
  const file = path.join(ROOT, "data/pocs", slug, "project.json");
  const p = read(file) as ContractProject;
  // Only what units have: not a floor's "few left", nor a field no unit fills.
  const used = (id: string) => p.scenes.some((s) => s.hotspots?.some((h) => h.categories?.status && (h.categories[id] !== undefined || h.values?.[id] !== undefined)));
  const source = poc.source?.(p) ?? standardSource(p, [...Object.keys(p.categories ?? {}), ...Object.keys(p.values ?? {})].filter((id) => !used(id)));
  const out = path.join(ROOT, "data/reference-api", `${slug}.json`);
  const before = new Map<string, UnitsApiUnit>(fs.existsSync(out) ? (read(out).units as UnitsApiUnit[]).map((u) => [u.id, u]) : []);
  const scenes = new Map(p.scenes.map((s) => [s.id, s]));
  const units = new Map<string, UnitsApiUnit>();
  for (const s of p.scenes)
    for (const h of s.hotspots ?? []) {
      const id = h.unitRef ?? h.id;
      const c = h.categories ?? {}, v = h.values ?? {};
      if (!c.status || units.has(id) || (source.link !== "id" && !h.unitRef)) continue;
      const home = s.floor === undefined ? s : (scenes.get(s.parent ?? "") ?? s);
      const row = (label: string) => h.info?.rows?.find((r) => r.label === label)?.value;
      const count = (label: string) => (/^\d+$/.test(row(label) ?? "") ? Number(row(label)) : undefined);
      const type = c.type ?? c.typology ?? c.apartment ?? "unit";
      const floor = v.floor ?? s.floor ?? (/-f(\d+)$/.exec(h.link ?? "")?.[1] && Number(/-f(\d+)$/.exec(h.link!)![1]));
      const status = c.status === "unassigned" ? "unreleased" : c.status;
      if (!(UNIT_STATUSES as readonly string[]).includes(status)) throw new Error(`${slug}/${id}: status "${status}" isn't in the standard`);
      const villa = !!c.typology || type === "villa";
      const kept = before.get(id);
      const facade = /Façade (Type \d)/.exec(h.info?.subtitle ?? "")?.[1];
      units.set(id, {
        id,
        name: h.info?.title ?? h.label ?? id,
        kind: villa ? "villa" : "apartment",
        type,
        status: kept?.status ?? (status as UnitsApiUnit["status"]),
        price: kept ? kept.price : (v.price ?? null),
        location: { ...(c.typology ? { cluster: s.title.split(" · ")[0] } : { building: home.title }), ...(source.fields.floor && { floor: floor || null }) },
        bedrooms: v.bedrooms ?? count("Bedrooms") ?? (/^studio$/i.test(row("Bedrooms") ?? "") || type === "studio" ? 0 : (Number(/(\d)br/.exec(type)?.[1]) || null)),
        ...(count("Bathrooms") !== undefined && { bathrooms: count("Bathrooms") }),
        ...(count("Parking") !== undefined && { parking: count("Parking") }),
        areas: { ...(c.typology ? { plot: v.area ?? null, gfa: v.gfa ?? null, interior: null } : c.apartment ? { plot: null, gfa: null, interior: v.sellable ?? null } : { total: v.area ?? null }), ...(v.interior !== undefined && { interior: v.interior }), ...(v.balcony !== undefined && { balcony: v.balcony }) },
        attributes: { ...((row("View") ?? c.view) && { view: row("View") ?? c.view }), ...((c.typology || c.apartment) && { typology: c.typology ?? null, apartment: c.apartment ?? null, facade: facade ? facade.toLowerCase().replace(" ", "-") : null }) },
        updatedAt: kept?.updatedAt ?? STAMP,
      });
    }
  // A details page of a unit that isn't drawn (UAE's 4-bedroom villa).
  for (const s of p.scenes) {
    const d = s.details;
    if (!d?.unitRef || units.has(d.unitRef)) continue;
    const stat = (label: string) => d.stats?.find((x) => x.label === label)?.value ?? null;
    const beds = stat("Bedrooms");
    units.set(d.unitRef, { id: d.unitRef, name: d.title, kind: "villa", type: `villa-${beds}br`, status: (d.status ?? "available") as UnitsApiUnit["status"], price: stat("Price"), bedrooms: beds, parking: stat("Parking"), areas: { plot: stat("Plot area"), gfa: stat("GFA") }, attributes: { facade: (d.specs?.find((x) => x.label === "Façade")?.value ?? "").toLowerCase().replace(" ", "-") }, updatedAt: STAMP });
  }
  const data = { apiVersion: "1.0", projectId: slug, currency: poc.currency, areaUnit: poc.areaUnit, updatedAt: STAMP, units: [...units.values()] };
  const wrong = checkUnitsResponse({ ...data, page: 1, pageSize: 500, total: units.size }).filter((x) => !x.includes("on a page of"));
  if (wrong.length) throw new Error(`${slug}:\n${wrong.slice(0, 5).join("\n")}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // One unit per line: small, and a change to one unit is a one-line diff.
  const { units: list, ...head } = data;
  fs.writeFileSync(out, `${JSON.stringify(head).slice(0, -1)},"units":[\n${list.map((u) => JSON.stringify(u)).join(",\n")}\n]}\n`);
  const { scenes: s, ...rest } = p;
  fs.writeFileSync(file, JSON.stringify(p.dataSource ? { ...p, dataSource: { units: source } } : { ...rest, dataSource: { units: source }, scenes: s }, null, 1) + "\n");
  console.log(`✔ ${slug}: ${units.size} units, live: ${Object.keys(source.fields).join(", ")}`);
}
