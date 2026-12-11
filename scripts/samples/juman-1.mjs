/**
 * Dummy unit data for one apartment building, on the pattern of ICTReD's
 * "Luluat Al Raha › Juman 1" step (unit types Studio … 4 Bedroom + M,
 * sellable area 46–348 m²): made-up values, for wiring up the SVG editor and
 * the importer before real data arrives.
 *
 *   node scripts/samples/juman-1.mjs
 *
 * Writes data/samples/juman-1/:
 * - juman-1-units.xlsx: first sheet "Units", the one the SVG editor
 *   (svg-footprint-generator → Plot details) reads: its own columns hotspotId
 *   / zone / plotLabel / status / parking, plus columns it keeps as extra
 *   (Unit Type, Sellable Area (sq m), …); then "Summary" (formulas) and
 *   "Read me".
 * - details.json: the same rows as the editor stores them after that upload
 *   (its `details`: hotspot ID → fields, extra columns as text), which
 *   `npm run import-editor` reads from the editor's backup.
 */
import fs from "node:fs";
import path from "node:path";
import { fill, head, table, writeWorkbook } from "../pocs/datasheet.mjs";

const OUT = path.join(import.meta.dirname, "..", "..", "data", "samples", "juman-1");
const ZONE = "Juman 1";
const FLOORS = 9;

/** Unit types, ICTReD's order: [label, bedrooms, maid's room, internal m², balcony m², parking, AED/m²]. */
const TYPES = {
  studio: ["Studio", 0, false, [40, 44], [6, 8], 1, 21500],
  "1br": ["1 Bedroom", 1, false, [64, 70], [9, 11], 1, 20500],
  "2br": ["2 Bedroom", 2, false, [104, 112], [13, 16], 1, 19500],
  "2brm": ["2 Bedroom + M", 2, true, [134, 142], [16, 20], 2, 19000],
  "3brm": ["3 Bedroom + M", 3, true, [182, 196], [22, 26], 2, 18500],
  "4brm": ["4 Bedroom + M", 4, true, [262, 288], [34, 40], 3, 18000],
};
/** The façade's 12 stacks, left to right (unit xx01 … xx12): larger units at the ends. */
const STACKS = ["4brm", "3brm", "2brm", "1br", "2br", "studio", "studio", "2br", "1br", "2brm", "3brm", "4brm"];
const STATUS = [["Available", 70], ["Booked", 12], ["Sold", 18]]; // the editor's status values

// Seeded, so a re-run writes the same file.
let seed = 20261208;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const between = ([lo, hi]) => Math.round((lo + rand() * (hi - lo)) * 2) / 2;
const pick = (weighted) => {
  let r = rand() * weighted.reduce((n, [, w]) => n + w, 0);
  return weighted.find(([, w]) => (r -= w) < 0)[0];
};

const units = [];
for (let floor = 1; floor <= FLOORS; floor++) {
  STACKS.forEach((type, i) => {
    const [label, bedrooms, maid, internalRange, balconyRange, parking, rate] = TYPES[type];
    // The top floor's end units are the largest (348 m², the range's top).
    const top = floor === FLOORS && type === "4brm";
    const internal = top ? 300 : between(internalRange);
    const balcony = top ? 48 : between(balconyRange);
    const sellable = internal + balcony;
    const number = `${floor}${String(i + 1).padStart(2, "0")}`;
    units.push({
      hotspotId: `J1-${number}`, zone: ZONE, plotLabel: number, status: pick(STATUS), parking,
      type: label, floor, bedrooms, maid: maid ? "Yes" : "No", internal, balcony, sellable,
      view: i === 0 || i === STACKS.length - 1 ? "Marina & sea" : "Marina",
      price: Math.round((sellable * rate * (1 + 0.01 * floor)) / 1000) * 1000,
    });
  });
}

// The editor's columns, then extra ones (named so the editor doesn't take them for its own fields).
const COLUMNS = [
  ["hotspotId", "hotspotId", 2.6], ["zone", "zone", 2.4], ["plotLabel", "plotLabel", 2.2], ["status", "status", 2.4], ["parking", "parking", 2],
  ["Unit Type", "type", 3.6], ["Floor", "floor", 1.6], ["Bedrooms", "bedrooms", 2.2], ["Maid's Room", "maid", 2.6],
  ["Internal Area (sq m)", "internal", 3.6], ["Balcony Area (sq m)", "balcony", 3.6], ["Sellable Area (sq m)", "sellable", 3.6],
  ["View", "view", 3], ["Price (AED)", "price", 3],
];
const ID_KEYS = new Set(["hotspotId", "zone", "plotLabel"]);

const unitSheet = table("Units", COLUMNS.map(([, , w]) => w), [
  head(COLUMNS.map(([h]) => h)),
  ...units.map((u) => COLUMNS.map(([, k]) => (ID_KEYS.has(k) ? u[k] : fill(u[k])))),
]);

// Summary: counts per type (COUNTIFS over the Units sheet), each formula
// with its result worked out here too (see datasheet.mjs `cell`).
const last = units.length + 1;
const typeCol = "F", statusCol = "D", areaCol = "L";
const typeLabels = Object.values(TYPES).map(([l]) => l);
const range = (c) => `[Units.$${c}$2:.$${c}$${last}]`;
const ofType = (label) => units.filter((u) => u.type === label);
const areas = (list) => list.map((u) => u.sellable);
const rowsByType = typeLabels.map((label, i) => {
  const r = i + 2, list = ofType(label);
  const countIf = (status) => ({ f: `of:=COUNTIFS(${range(typeCol)};[.A${r}];${range(statusCol)};"${status}")`, v: list.filter((u) => u.status === status).length });
  return [label, { f: `of:=COUNTIF(${range(typeCol)};[.A${r}])`, v: list.length }, countIf("Available"), countIf("Booked"), countIf("Sold"),
    { f: `of:=COM.MICROSOFT.MINIFS(${range(areaCol)};${range(typeCol)};[.A${r}])`, v: Math.min(...areas(list)) },
    { f: `of:=COM.MICROSOFT.MAXIFS(${range(areaCol)};${range(typeCol)};[.A${r}])`, v: Math.max(...areas(list)) }];
});
const sumOf = (col) => rowsByType.reduce((n, row) => n + row[col].v, 0);
const summary = table("Summary", [4.5, 2.4, 2.4, 2.4, 2.4, 3.6, 3.6], [
  head(["Unit Type", "Units", "Available", "Booked", "Sold", "Min sellable (sq m)", "Max sellable (sq m)"]),
  ...rowsByType,
  ["Total", ...["B", "C", "D", "E"].map((c, i) => ({ f: `of:=SUM([.${c}2:.${c}${typeLabels.length + 1}])`, v: sumOf(i + 1) })),
    { f: `of:=MIN(${range(areaCol)})`, v: Math.min(...areas(units)) }, { f: `of:=MAX(${range(areaCol)})`, v: Math.max(...areas(units)) }],
]);

const readme = table("Read me", [6, 24], [
  [{ v: `${ZONE}: unit data (dummy)`, s: "ti" }],
  [],
  ["What this is", "Made-up data for one apartment building, on the pattern of ICTReD's Luluat Al Raha › Juman 1 step: 108 units on 9 floors, 12 a floor. Not real units, prices or availability."],
  [{ v: "Yellow cells", s: "in" }, "The unit's details: fill in or correct."],
  ["White cells", "hotspotId / zone / plotLabel: how the map finds each unit's shape. Name each unit's shape in the SVG editor with its hotspotId (J1-101) or its plotLabel (101)."],
  [],
  ["Loading it", "SVG editor → Plot details → upload this file. The editor reads the first sheet (Units) only; keep it first and keep row 1 as the headers."],
  ["Editor columns", "hotspotId, zone, plotLabel, status (Available / Booked / Sold / Blocked / Unassigned), parking (a whole number)."],
  ["Extra columns", "Unit Type, Floor, Bedrooms, Maid's Room, Internal / Balcony / Sellable Area (sq m), View, Price (AED). The editor keeps them as they are; the importer turns Unit Type into the type filter and colours and Sellable Area into the area slider, and shows every column on the unit's card."],
  ["Unit Type values", typeLabels.join(" / ")],
  ["Numbers", "Areas in square metres, prices in AED, as plain numbers (no units or commas)."],
  ["Editor warnings", "The editor will note Typology / Facade / Plot area as missing: those are villa fields, not used for apartments. The rows are still saved."],
  ["Summary sheet", "Counts per unit type and status, and the sellable area range, worked out from the Units sheet."],
]);

fs.mkdirSync(OUT, { recursive: true });
writeWorkbook(path.join(OUT, "juman-1-units.xlsx"), [unitSheet, summary, readme]);

// What the editor stores for these rows: its fields typed, other columns in `extra` as text.
const text = (v) => String(v);
const details = Object.fromEntries(units.map((u) => [u.hotspotId, {
  hotspotId: u.hotspotId, zone: u.zone, plotLabel: u.plotLabel, status: u.status, parking: u.parking,
  extra: Object.fromEntries(COLUMNS.filter(([h]) => h !== "hotspotId" && !["zone", "plotLabel", "status", "parking"].includes(h)).map(([h, k]) => [h, text(u[k])])),
}]));
fs.writeFileSync(path.join(OUT, "details.json"), JSON.stringify(details, null, 2) + "\n");
console.log(`✔ ${units.length} units → ${path.relative(process.cwd(), OUT)}/ (juman-1-units.xlsx, details.json)`);
