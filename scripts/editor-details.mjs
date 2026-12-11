/**
 * The SVG editor's `details` (the Excel sheet loaded into the editor) →
 * plot data, category / value definitions and per-map filters.
 * Used by import-editor.mjs.
 */

export const slug = (s) => String(s).toLowerCase().replace(/([a-z])(\d)/g, "$1-$2").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const norm = (s) => String(s ?? "").trim().toLowerCase();
const human = (k) => k.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

/** Default colours for the usual statuses; anything else takes the palette in turn. */
const STATUS_COLORS = {
  available: "#22c55e", booked: "#f59e0b", reserved: "#f59e0b", "on-hold": "#f59e0b",
  blocked: "#94a3b8", sold: "#ef4444", unavailable: "#ef4444", unassigned: "#64748b",
};
const PALETTE = ["#0ea5e9", "#a855f7", "#14b8a6", "#ec4899", "#84cc16", "#f97316"];

/** Apartment unit types (ICTReD's Juman 1 filter), in its order and colours. */
const UNIT_TYPES = [
  ["studio", "#d4c05a"], ["1-bedroom", "#7cbd78"], ["2-bedroom", "#5bb3a5"],
  ["2-bedroom-m", "#5b8fd8"], ["3-bedroom-m", "#8b6fd8"], ["4-bedroom-m", "#a75db4"],
];

/** Detail columns → categories (filters, colours) and values (numbers):
 *  [the editor's field or its extra columns' names (any case / spacing), label, unit, prefix].
 *  Editor fields come typed; extra columns as text (numbers are read from it). */
const CATEGORY_FIELDS = {
  status: [["status"], "Status"],
  typology: [["mdTypology"], "Typology"],
  type: [["Unit Type", "unitType", "Apartment Type"], "Type"],
};
const VALUE_FIELDS = {
  area: [["mdPlotArea"], "Plot area", "m²"], gfa: [["gfa"], "GFA", "m²"], parking: [["parking"], "Parking"],
  sellable: [["Sellable Area (sq m)", "Sellable Area", "sellableArea"], "Sellable area", "m²"],
  price: [["Price (AED)", "price"], "Price", undefined, "AED"],
};
/** Editor fields not shown as card lines (the matching ids and the typed fields above). */
const SKIP = new Set(["hotspotId", "plotLabel", "extra", "status", "mdTypology", "mdPlotArea", "gfa", "parking"]);
const RANGE_ORDER = ["sellable", "area", "gfa", "parking"];

const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
/** The extra column that is one of `names`, if any. */
const extraKey = (row, names) => Object.keys(row.extra ?? {}).find((k) => names.map(key).includes(key(k)));
/** A field's value: the editor's own field, else a matching extra column. */
function field(row, names) {
  for (const n of names) if (row[n] !== undefined && row[n] !== "") return row[n];
  const k = extraKey(row, names);
  return k === undefined ? undefined : row.extra[k];
}
const number = (v) => {
  if (typeof v === "number") return v;
  const n = typeof v === "string" ? Number(v.replace(/[, ]|m²|sqm|aed/gi, "")) : NaN;
  return v !== "" && Number.isFinite(n) ? n : undefined;
};

/** Rows findable by their key, `hotspotId` or `plotLabel` (any case). */
export function indexDetails(details) {
  const index = new Map();
  for (const [key, row] of Object.entries(details ?? {}))
    for (const k of [key, row?.hotspotId, row?.plotLabel]) if (k && !index.has(norm(k))) index.set(norm(k), { key, row });
  return index;
}

/** The row for a shape: by its id, then by its label. */
export const findRow = (index, shape) => index.get(norm(shape.id)) ?? (shape.label ? index.get(norm(shape.label)) : undefined);

/** One row → { categories, values, rows } for a hotspot (empty parts left out). */
export function plotData(row) {
  const categories = {}, values = {}, rows = [];
  for (const [id, [names]] of Object.entries(CATEGORY_FIELDS)) { const v = field(row, names); if (v) categories[id] = slug(v); }
  for (const [id, [names]] of Object.entries(VALUE_FIELDS)) { const n = number(field(row, names)); if (n !== undefined) values[id] = n; }
  const line = (label, v) => {
    const value = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
    if (value) rows.push({ label: human(label), value });
  };
  // Extra columns read as a category / value show as its chip / formatted row instead.
  const used = new Set([...Object.values(CATEGORY_FIELDS), ...Object.values(VALUE_FIELDS)].map(([names]) => extraKey(row, names)).filter(Boolean));
  for (const [k, v] of Object.entries(row)) if (!SKIP.has(k)) line(k === "facadeOption" ? "Facade" : k, v);
  for (const [k, v] of Object.entries(row.extra ?? {})) if (!used.has(k)) line(k, v);
  return { categories, values, rows };
}

/** Definitions for what the matched rows use, added to the current ones:
 *  existing labels / colours are kept, new options are appended. */
export function definitions(used, prev = {}) {
  const categories = structuredClone(prev.categories ?? {});
  const values = structuredClone(prev.values ?? {});
  let extra = 0;
  const typeOrder = UNIT_TYPES.map(([v]) => v);
  for (const [id, [names, label]] of Object.entries(CATEGORY_FIELDS)) {
    const raw = [...new Set(used.map((r) => field(r, names)).filter(Boolean))];
    if (!raw.length) continue;
    // Unit types in ICTReD's order (Studio … 4 Bedroom + M), statuses Available
    // first (STATUS_COLORS' order); unknown ones after.
    const order = id === "type" ? typeOrder : id === "status" ? Object.keys(STATUS_COLORS) : null;
    if (order) raw.sort((a, b) => (order.indexOf(slug(a)) + 1 || 99) - (order.indexOf(slug(b)) + 1 || 99));
    const cat = (categories[id] ??= { label, options: [] });
    for (const text of raw) {
      const value = slug(text);
      if (cat.options.some((o) => o.value === value)) continue;
      const color = id === "status" ? STATUS_COLORS[value] ?? PALETTE[extra++ % PALETTE.length]
        : id === "type" ? UNIT_TYPES.find(([v]) => v === value)?.[1] ?? PALETTE[extra++ % PALETTE.length] : undefined;
      cat.options.push({ value, label: String(text).trim(), ...(color && { color }) });
    }
  }
  for (const [id, [names, label, unit, prefix]] of Object.entries(VALUE_FIELDS))
    if (!values[id] && used.some((r) => number(field(r, names)) !== undefined)) values[id] = { label, ...(unit && { unit }), ...(prefix && { prefix }) };
  return { categories, values };
}

/** Colours + filters for a map whose plots have data, unless it already has
 *  its own. A map of apartments (a unit type on its plots) gets ICTReD's
 *  Juman 1 filters: coloured by type, Type checkboxes + Sellable area slider. */
export function sceneFilters(scene) {
  if (scene.filters) return {};
  const has = (kind, id) => scene.hotspots?.some((h) => h[kind]?.[id] !== undefined);
  if (has("categories", "type")) {
    return {
      ...(!scene.colorBy && { colorBy: "type" }),
      filters: { categories: ["type"], ranges: has("values", "sellable") ? ["sellable"] : [], search: true },
    };
  }
  const categories = Object.keys(CATEGORY_FIELDS).filter((id) => has("categories", id));
  const ranges = RANGE_ORDER.filter((id) => has("values", id));
  if (!categories.length && !ranges.length) return {};
  return {
    ...(!scene.colorBy && categories.includes("status") && { colorBy: "status" }),
    filters: { categories, ranges, search: true },
  };
}
