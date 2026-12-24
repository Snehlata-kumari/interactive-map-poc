/** Scene tree helpers, colours and data checks — pure, shared by client and BFF. */
// resolve.ts directly, not "@/contract": that index pulls zod into the bundle.
import { resolveProject } from "@/contract/resolve.ts";
import type { ContractProject } from "@/contract/schema.ts";
import type { ContentPatch, Hotspot, Point, Project, Scene, Unit, ValueField, VillaDetails } from "./schema";

/** Any parsed JSON as a Project: an empty or partial file (`{}`) becomes an
 *  empty project, so the UI shows "No map data yet" instead of crashing.
 *  Shared resources (contract v1: `{ use: slot }` media, `asset:` refs) are
 *  resolved here, so the viewer only ever sees plain media lists. */
export function toProject(json: unknown): Project {
  const raw = (json && typeof json === "object" && !Array.isArray(json) ? json : {}) as Partial<ContractProject>;
  return resolveProject({
    ...raw,
    name: typeof raw.name === "string" ? raw.name : "",
    rootScene: typeof raw.rootScene === "string" ? raw.rootScene : "",
    scenes: Array.isArray(raw.scenes) ? raw.scenes : [],
  });
}

/** "AED 3,412,790" / "157.75 sq m". */
export const formatValue = (v: number, field: ValueField) =>
  `${field.prefix ? `${field.prefix} ` : ""}${v.toLocaleString()}${field.unit ? ` ${field.unit}` : ""}`;

/** Scenes with a `floor` that open from `from`, top floor first (floor picker). */
export const floorsOf = (p: Project, from: Scene) =>
  p.scenes.filter((s) => s.floor !== undefined && opensFrom(from, s)).sort((a, b) => b.floor! - a.floor!);

/** Units (hotspots with data and no onward link) in a scene, or in the scenes
 *  it opens (a building → its floors), up to two levels down. Façade units
 *  link to their floor, so the floors are counted, each once; so are floors
 *  nothing is drawn for (hidden in the photo), which the floor picker opens. */
export function unitsIn(p: Project, id: string, depth = 0): NonNullable<Hotspot["categories"]>[] {
  const scene = getScene(p, id);
  const hotspots = scene?.hotspots ?? [];
  if (hotspots.some((h) => (h.categories || h.values) && !h.link)) return hotspots.map((h) => h.categories ?? {});
  if (!scene || depth >= 2) return [];
  const opens = new Set([...hotspots.flatMap((h) => (h.link ? [h.link] : [])), ...floorsOf(p, scene).map((f) => f.id)]);
  return [...opens].flatMap((l) => unitsIn(p, l, depth + 1));
}

export const getScene = (p: Project, id: string) => p.scenes.find((s) => s.id === id);

/** Root → scene, following `parent`: the default path to a scene. */
export function sceneChain(p: Project, scene: Scene): Scene[] {
  const chain: Scene[] = [];
  for (let s: Scene | undefined = scene; s && !chain.includes(s); s = s.parent ? getScene(p, s.parent) : undefined)
    chain.unshift(s);
  return chain;
}

/** URL of a chain (root → … → scene): its ids below the root (root = "/"). */
export const chainPath = (p: Project, chain: Scene[]) =>
  "/" + chain.map((s) => s.id).filter((id) => id !== p.rootScene).join("/");

/** Default URL of a scene, through its `parent`s. */
export function scenePath(p: Project, id: string): string {
  const scene = getScene(p, id);
  return scene ? chainPath(p, sceneChain(p, scene)) : "/";
}

/** A scene opens from its parent, from any other side of its parent
 *  (`angles`: a floor opens from every view of its building), or via a link,
 *  also one to another side of it (Change View keeps working on that path). */
export const opensFrom = (from: Scene, to: Scene) =>
  to.parent === from.id || !!(to.parent && from.angles?.some((a) => a.scene === to.parent)) ||
  linksTo(from, to.id) || !!to.angles?.some((a) => linksTo(from, a.scene)) ||
  // Another side of the scene itself: only the start scene has nothing before it to open that from.
  !!from.angles?.some((a) => a.scene === to.id);

/** The way to another side of the scene on screen (Change View): in its place
 *  on the path; the start scene's other sides come one step after it. */
export function sideChain(chain: Scene[], to: Scene): Scene[] {
  const at = chain.indexOf(to);
  if (at >= 0) return chain.slice(0, at + 1);
  return [...(chain.length > 1 ? chain.slice(0, -1) : chain), to];
}

const linksTo = (from: Scene, id: string) =>
  !!from.hotspots?.some((h) => h.link === id) || !!from.markers?.some((m) => m.link === id);

/** The chain a URL walks (root → … → scene), or undefined (→ 404). Each step
 *  must open from the one before, so the URL keeps the path actually taken. */
export function chainFromPath(p: Project, segments: string[]): Scene[] | undefined {
  const root = getScene(p, p.rootScene);
  if (!root) return undefined;
  const chain = [root];
  for (const id of segments) {
    const next = getScene(p, id);
    if (!next || chain.includes(next) || !opensFrom(chain.at(-1)!, next)) return undefined;
    chain.push(next);
  }
  return chain;
}

/** Where a `link` from the end of `chain` goes: one level deeper, keeping the
 *  path; back up if the target is already on the path. */
export function linkPath(p: Project, chain: Scene[], link: string): string {
  const at = chain.findIndex((s) => s.id === link);
  if (at >= 0) return chainPath(p, chain.slice(0, at + 1));
  const target = getScene(p, link);
  return target ? chainPath(p, [...chain, target]) : "/";
}

export function centroid(points: Point[]): Point {
  const n = points.length || 1;
  return [points.reduce((a, [x]) => a + x, 0) / n, points.reduce((a, [, y]) => a + y, 0) / n];
}

export const NEUTRAL = "#94a3b8";

/** The project with a scene's `palette` laid over its category colours. */
export function withPalette(p: Project, palette?: Record<string, Record<string, string>>): Project {
  if (!palette || !p.categories) return p;
  const categories = { ...p.categories };
  for (const [cat, colors] of Object.entries(palette)) {
    const c = categories[cat];
    if (c) categories[cat] = { ...c, options: c.options.map((o) => (colors[o.value] ? { ...o, color: colors[o.value] } : o)) };
  }
  return { ...p, categories };
}

export function hotspotColor(p: Project, h: Hotspot, colorBy?: string): string {
  if (h.color) return h.color;
  if (!colorBy) return NEUTRAL;
  const value = h.categories?.[colorBy];
  return p.categories?.[colorBy]?.options.find((o) => o.value === value)?.color ?? NEUTRAL;
}

/** Content from the API laid over the project — text, images, data; the
 *  geometry is always project.json's. An entry with no matching shape is ignored. */
export function applyPatch(base: Project, patch: ContentPatch): Project {
  const p: Project = structuredClone(base);
  if (patch.project?.name) p.name = patch.project.name;
  for (const s of p.scenes ?? []) {
    Object.assign(s, defined(patch.scenes?.[s.id]));
    for (const h of s.hotspots ?? []) {
      const c = patch.hotspots?.[`${s.id}/${h.id}`];
      if (!c) continue;
      Object.assign(h, defined({ ...c, categories: undefined, values: undefined, info: undefined }));
      if (c.categories) h.categories = { ...h.categories, ...c.categories };
      if (c.values) h.values = { ...h.values, ...c.values };
      if (c.info) h.info = { ...h.info, ...c.info };
    }
    for (const m of s.markers ?? []) {
      const c = patch.markers?.[`${s.id}/${m.id}`];
      if (c) Object.assign(m, defined({ ...c, info: c.info && { ...m.info, ...c.info } }));
    }
  }
  return p;
}

/** Data without the named categories / values. */
function dropFields<T extends { categories?: Record<string, string>; values?: Record<string, number> }>(x: T, names: string[]): T {
  if (!names.length) return x;
  const keep = <V,>(o?: Record<string, V>) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !names.includes(k)));
  return { ...x, categories: keep(x.categories), values: keep(x.values) };
}

/** Live units over a scene's hotspots (by `unitRef`, else id). `pending`:
 *  fields to leave out of linked hotspots while no answer has come yet. */
export function withUnits(hotspots: Hotspot[], units: Unit[], sceneId: string, pending?: { fields: string[]; byId?: boolean }): Hotspot[] {
  if (pending) return hotspots.map((h) => (h.unitRef || pending.byId ? dropFields(h, pending.fields) : h));
  if (!units.length) return hotspots;
  const byId = new Map(units.filter((u) => !u.scene || u.scene === sceneId).map((u) => [u.id, u]));
  return hotspots.map((h) => {
    const u = byId.get(h.unitRef ?? h.id);
    if (!u) return h;
    // Marked as linked, so its full page hides what is held back too.
    const linked = u.hide?.length ? { ...h, unitRef: u.id } : h;
    return dropFields({ ...linked, categories: { ...h.categories, ...u.categories }, values: { ...h.values, ...u.values } }, u.hide ?? []);
  });
}

/** The project with an option for every live category value it doesn't know
 *  ("On hold"), shown as the API sent it, in the neutral colour. */
export function withUnitOptions(p: Project, units: Unit[]): Project {
  let categories = p.categories;
  for (const u of units)
    for (const [id, value] of Object.entries(u.categories ?? {})) {
      const c = categories?.[id];
      if (!c || c.options.some((o) => o.value === value)) continue;
      const color = c.options.some((o) => o.color) ? NEUTRAL : undefined;
      categories = { ...categories, [id]: { ...c, options: [...c.options, { value, label: value, color }] } };
    }
  return categories === p.categories ? p : { ...p, categories };
}

/** A unit's full page with its live data: the status badge, and each headline
 *  number or specification labelled like a live field ("Price", "Status"). */
export function withUnitDetails(p: Project, d: VillaDetails, units: Unit[], pending?: string[]): VillaDetails {
  const unit = d.unitRef ? units.find((u) => u.id === d.unitRef) : undefined;
  const hide = pending ?? unit?.hide ?? [];
  if (!d.unitRef || (!unit && !pending)) return d;
  const { categories = {}, values = {} } = pending ? {} : unit!;
  const hidden = new Set(hide.flatMap((id) => p.values?.[id]?.label ?? p.categories?.[id]?.label ?? []));
  const numbers = new Map(Object.entries(values).flatMap(([id, v]) => (p.values?.[id] ? [[p.values[id].label, { v, field: p.values[id] }] as const] : [])));
  const texts = new Map([
    ...[...numbers].map(([label, { v, field }]) => [label, formatValue(v, field)] as const),
    ...Object.entries(categories).flatMap(([id, v]) => {
      const c = p.categories?.[id];
      return c ? [[c.label, c.options.find((o) => o.value === v)?.label ?? v] as const] : [];
    }),
  ]);
  return {
    ...d,
    status: hide.includes("status") ? undefined : (categories.status ?? d.status),
    stats: d.stats?.filter((s) => !hidden.has(s.label)).map((s) => ({ ...s, value: numbers.get(s.label)?.v ?? s.value })),
    specs: d.specs?.filter((s) => !hidden.has(s.label)).map((s) => ({ ...s, value: texts.get(s.label) ?? s.value })),
  };
}

/** A unit's full page (`info.details`), saying what its outline says: an
 *  imported or edited status, price… shows on both. */
export function unitPage(p: Project, h: Hotspot): VillaDetails | undefined {
  const d = h.info?.details;
  if (!d) return undefined;
  // A live unit without a value has it held back; a saved one just never had it.
  const hide = h.unitRef ? Object.keys(p.values ?? {}).filter((id) => h.values?.[id] === undefined) : [];
  const page = withUnitDetails(p, { ...d, unitRef: h.id }, [{ id: h.id, categories: h.categories, values: h.values, hide }]);
  return { ...page, unitRef: d.unitRef };
}

/** A page several units share (every 4-bedroom villa opens the same scene),
 *  for the unit it was opened from: its name, status and numbers, and what its
 *  card says under the same labels. The pictures and plan stay the type's; a
 *  cutsheet is only shown for the unit it was made for. */
export function sharedPage(p: Project, d: VillaDetails, h: Hotspot): VillaDetails {
  const id = h.unitRef ?? h.id;
  const name = h.info?.title ?? h.label ?? h.id;
  const own = d.unitRef ? d.unitRef === id : d.title === name;
  // "Villa 6BR · Façade Type 3 · Cluster MT07": facts, and what is after a label.
  const facts = h.info?.subtitle?.split(" · ") ?? [];
  const said = (label: string) => h.info?.rows?.find((r) => r.label === label)?.value ?? facts.find((f) => f.startsWith(`${label} `))?.slice(label.length + 1);
  const number = (s: string) => /\d{2,}$/.exec(s)?.[0];
  const [was, is] = [number(d.title), number(name)];
  const row = (r: { label: string; value: string }) => ({
    ...r,
    value: said(r.label) ?? (r.value === d.title ? name : was && is && number(r.value) === was ? r.value.slice(0, -was.length) + is : r.value),
  });
  const page: VillaDetails = {
    ...d,
    title: name,
    subtitle: facts.length ? facts.slice(0, d.subtitle?.length ?? facts.length) : d.subtitle,
    stats: d.stats?.map((s) => ({ ...s, value: Number(said(s.label) ?? NaN) || s.value })),
    specs: d.specs?.map(row),
    location: d.location?.map(row),
    cutsheet: own ? d.cutsheet : undefined,
  };
  return { ...unitPage(p, { ...h, info: { details: page } })!, unitRef: id };
}

const defined = <T extends object>(o: T | undefined) =>
  Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => v !== undefined)) as Partial<T>;

/** Mistakes in project.json, shown in the dev console. */
export function checkProject(p: Project): string[] {
  const problems: string[] = [];
  const ids = new Set((p.scenes ?? []).map((s) => s.id));
  const pct = (pt: Point) => pt.every((v) => typeof v === "number" && v >= 0 && v <= 100);
  if (!ids.has(p.rootScene)) problems.push(`rootScene "${p.rootScene}" is not a scene`);
  for (const [k, c] of Object.entries(p.markerCategories ?? {}))
    if (c.landmark && !c.style && !c.icon && p.scenes.some((s) => s.markers?.some((m) => m.category === k && !m.icon))) problems.push(`markerCategories.${k}: landmark markers need an icon (the category's or each marker's)`);
  for (const s of p.scenes ?? []) {
    if (s.parent && !ids.has(s.parent)) problems.push(`scene "${s.id}": parent "${s.parent}" not found`);
    if (s.colorBy && !p.categories?.[s.colorBy]) problems.push(`scene "${s.id}": colorBy "${s.colorBy}" not a category`);
    if (s.focus && !s.focus.every((n) => n >= 0 && n <= 100)) problems.push(`scene "${s.id}": focus must be image percentages (0–100)`);
    if (s.hotspotColor && !/^#[0-9a-f]{6}$/i.test(s.hotspotColor)) problems.push(`scene "${s.id}": hotspotColor "${s.hotspotColor}" is not a #rrggbb colour`);
    for (const c of s.filters?.categories ?? []) if (!p.categories?.[c]) problems.push(`scene "${s.id}": filter "${c}" not a category`);
    for (const v of s.filters?.ranges ?? []) if (!p.values?.[v]) problems.push(`scene "${s.id}": range filter "${v}" not a value`);
    for (const a of s.angles ?? []) if (!ids.has(a.scene)) problems.push(`scene "${s.id}": angle "${a.label}" → "${a.scene}" not a scene`);
    if (s.angles?.length && !s.angles.some((a) => a.scene === s.id)) problems.push(`scene "${s.id}": angles should list this scene too`);
    for (const [c, colors] of Object.entries(s.palette ?? {}))
      for (const v of Object.keys(colors)) if (!p.categories?.[c]?.options.some((o) => o.value === v)) problems.push(`scene "${s.id}": palette ${c}.${v} is not a category option`);
    if (s.hotspotOpacity && ![s.hotspotOpacity.rest, s.hotspotOpacity.lit].every((n) => n >= 0 && n <= 1)) problems.push(`scene "${s.id}": hotspotOpacity values must be 0–1`);
    if (s.details?.planScene && !ids.has(s.details.planScene)) problems.push(`scene "${s.id}": details.planScene "${s.details.planScene}" not a scene`);
    if (s.details?.status && !p.categories?.status?.options.some((o) => o.value === s.details!.status)) problems.push(`scene "${s.id}": details.status "${s.details.status}" not a status option`);
    for (const h of s.hotspots ?? []) {
      if (h.slot && !s.orbit) problems.push(`${s.id}/${h.id}: slot is only for orbit scenes`);
      if (h.slot && s.orbit && !s.orbit.tower) problems.push(`${s.id}/${h.id}: slot needs the orbit's tower`);
      if (h.slot && s.orbit?.tower && (h.slot.floor < 1 || h.slot.floor > s.orbit.tower.floors)) problems.push(`${s.id}/${h.id}: slot floor out of range`);
    }
    for (const h of s.hotspots ?? []) {
      if (!(h.slot && !h.points.length) && (h.points.length < 3 || !h.points.every(pct))) problems.push(`${s.id}/${h.id}: needs ≥3 points in 0–100`);
      if (h.link && !ids.has(h.link)) problems.push(`${s.id}/${h.id}: link "${h.link}" not a scene`);
      if (h.style && !["fill", "outline", "hidden", "invisible"].includes(h.style)) problems.push(`${s.id}/${h.id}: style "${h.style}" is not fill, outline, hidden or invisible`);
      // Unknown categories / options / values are silently ignored by the
      // filters, colours and card, so flag them here.
      for (const [c, v] of Object.entries(h.categories ?? {})) {
        const category = p.categories?.[c];
        if (!category) problems.push(`${s.id}/${h.id}: category "${c}" not defined in categories`);
        else if (!category.options.some((o) => o.value === v)) problems.push(`${s.id}/${h.id}: ${c} "${v}" not one of its options`);
      }
      for (const v of Object.keys(h.values ?? {})) if (!p.values?.[v]) problems.push(`${s.id}/${h.id}: value "${v}" not defined in values`);
    }
    for (const m of s.markers ?? []) {
      if (!pct(m.point)) problems.push(`${s.id}/${m.id}: point not in 0–100`);
      if (m.category && !p.markerCategories?.[m.category]) problems.push(`${s.id}/${m.id}: category "${m.category}" not in markerCategories`);
      if (m.link && !ids.has(m.link)) problems.push(`${s.id}/${m.id}: link "${m.link}" not a scene`);
      if (m.callout && (!m.link || typeof m.callout.image !== "string")) problems.push(`${s.id}/${m.id}: callout needs a link and an image`);
    }
    for (const x of [...(s.hotspots ?? []), ...(s.markers ?? [])]) {
      for (const a of x.info?.amenities ?? []) if (!p.amenities?.[a]) problems.push(`${s.id}/${x.id}: amenity "${a}" not in amenities`);
      const labels = new Set(x.info?.media?.map((m) => m.label));
      for (const m of x.info?.media ?? []) if (!["image", "video", "tour", "pdf", "model"].includes(m.type)) problems.push(`${s.id}/${x.id}: media type "${m.type}" is not image, video, tour, pdf or model`);
      for (const m of x.info?.media ?? [])
        for (const l of m.links ?? []) if (!labels.has(l.to)) problems.push(`${s.id}/${x.id}: tour link "${l.to}" (from "${m.label}") is not a media label`);
    }
  }
  return problems;
}
