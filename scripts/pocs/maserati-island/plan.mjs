/**
 * Mistral Reference 2's typical floor (floors 33–40), in metres: the one
 * geometry the floor-plan drawing (plan-svg.mjs), the floor scenes' unit
 * outlines and the 3D models (model.mjs) are all made from, so they agree.
 *
 * A double-loaded slab: a north row and a south row of apartments either side
 * of a corridor, the core (lifts, stairs, services) at the west end. Units are
 * numbered as on the orbit (FACE_MIX in specs/maserati-island.mjs):
 * 01 2BR · 02 1BR · 03 3BR · 04 Suite · 05 2BR · 06 3BR · 07 2BR · 08 1BR.
 *
 * Each unit is laid out along its façade: a front band of rooms with windows,
 * a 1.2 m hall, a back band of services; balconies jut 1.6 m past the façade.
 */

import { furnish, mul, spans, sub, unit } from "./geom.mjs";

export const DEPTH = 10; // façade to corridor
const FRONT = 5.6, HALL = 1.2; // front band, hall (the back band is the rest)
export const BALCONY = 1.6;
export const CORRIDOR = 2.5;
export const PLATE = { w: 50, h: DEPTH * 2 + CORRIDOR }; // without balconies

/** Rooms per type: front band, back band, as [name, width, kind]; widths are
 *  scaled to the unit's width. `balcony`: which front rooms have one. */
const LAYOUTS = {
  suite: { front: [["Studio", 1, "studio"]], back: [["Bath", 2.3, "bath"], ["Kitchenette", 3.2, "kitchen"]], balcony: ["Studio"], hall: false },
  "1br": { front: [["Living", 4.2, "living"], ["Bedroom", 3.3, "bedroom"]], back: [["Kitchen", 3, "kitchen"], ["Entry", 2, "entry"], ["Bath", 2.5, "bath"]], balcony: ["Living"] },
  "2br": {
    front: [["Living", 4.6, "living"], ["Master bedroom", 3.4, "master"], ["Bedroom", 2.9, "bedroom"]],
    back: [["Kitchen", 3.4, "kitchen"], ["Entry", 2.2, "entry"], ["Bath", 2.4, "bath"], ["En-suite", 2.4, "bath"]],
    balcony: ["Living", "Master bedroom"],
  },
  "3br": {
    front: [["Living", 5, "living"], ["Master bedroom", 3.4, "master"], ["Bedroom 2", 2.9, "bedroom"], ["Bedroom 3", 2.9, "bedroom"]],
    back: [["Kitchen", 3.8, "kitchen"], ["Dining", 2.8, "dining"], ["Entry", 2.2, "entry"], ["Bath", 2.4, "bath"], ["En-suite", 2.4, "bath"], ["Store", 0.6, "store"]],
    balcony: ["Living", "Master bedroom"],
  },
};

/** The rows, east → west: [unit number, type, width]. */
const NORTH = [[1, "2br", 11], [6, "3br", 14], [7, "2br", 10.5], [8, "1br", 7.5]];
const SOUTH = [[2, "1br", 7.5], [3, "3br", 14], [4, "suite", 5.5], [5, "2br", 10.5]];

/** Splits `w` in proportion to the template widths. */
const split = (parts, w) => {
  const sum = parts.reduce((a, p) => a + p[1], 0);
  let at = 0;
  return parts.map(([name, pw, kind]) => {
    const r = { name, kind, u: at, w: (pw / sum) * w };
    at += r.w;
    return r;
  });
};

/** One unit in its own frame: u along the façade (0…w), v from the façade inwards (0…DEPTH). */
function layout(type, w) {
  const L = LAYOUTS[type];
  const hall = L.hall === false ? 0 : HALL;
  const front = split(L.front, w).map((r) => ({ ...r, v: 0, d: hall ? FRONT : FRONT + 1 }));
  const backTop = hall ? FRONT + hall : FRONT + 1;
  const back = split(L.back, w).map((r) => ({ ...r, v: backTop, d: DEPTH - backTop }));
  const rooms = [...front, ...back];
  if (hall) rooms.push({ name: "Hall", kind: "hall", u: 0, v: FRONT, w, d: hall });
  const balconies = front.filter((r) => L.balcony.includes(r.name)).map((r) => ({ name: "Balcony", kind: "balcony", u: r.u + 0.15, v: -BALCONY, w: r.w - 0.3, d: BALCONY }));
  // Doors: front door from the corridor into the entry (or the kitchenette);
  // each room off the hall; the living room and kitchen open wide onto it.
  const doors = [];
  const entry = back.find((r) => r.kind === "entry") ?? back.find((r) => r.kind === "kitchen");
  doors.push({ u: entry.u + entry.w / 2, v: DEPTH, w: 1, main: true });
  if (hall) {
    for (const r of front) doors.push({ u: r.u + (r.kind === "living" ? r.w / 2 : r.w - 0.6), v: FRONT, w: r.kind === "living" ? 2.4 : 0.85 });
    for (const r of back) if (r.kind !== "entry") doors.push({ u: r.u + (["kitchen", "dining"].includes(r.kind) ? r.w / 2 : 0.6), v: FRONT + hall, w: ["kitchen", "dining"].includes(r.kind) ? Math.min(2, r.w - 0.6) : 0.75 });
  } else for (const r of back) if (r.kind === "bath") doors.push({ u: r.u + r.w / 2, v: backTop, w: 0.75 });
  // Glass on the façade of every front room; balcony doors are glass too.
  const windows = front.map((r) => ({ u: r.u + 0.4, w: r.w - 0.8 }));
  return { rooms, balconies, doors, windows };
}

/** A row on the plate (x west → east, 0…PLATE.w; y north → south, 0…PLATE.h), filled from the east. */
function row(list, north) {
  let east = PLATE.w;
  return list.map(([n, type, w]) => {
    const x = east - w;
    east = x;
    // North row: façade at y=0, u runs east→west so the plan reads the same as the south row mirrored.
    const toPlate = north
      ? (u, v) => [x + w - u, v]
      : (u, v) => [x + u, PLATE.h - v];
    return { n, id: String(n).padStart(2, "0"), type, w, x, north, toPlate, ...layout(type, w) };
  });
}

export const UNITS = [...row(NORTH, true), ...row(SOUTH, false)].sort((a, b) => a.n - b.n);
/** West end: the core. */
export const CORE = [
  { name: "Lifts", x: 0, y: DEPTH + CORRIDOR, w: 6.5, h: DEPTH * 0.55 },
  { name: "Stairs", x: 6.5, y: DEPTH + CORRIDOR, w: 6, h: DEPTH * 0.55 },
  { name: "Services", x: 0, y: DEPTH + CORRIDOR + DEPTH * 0.55, w: 12.5, h: DEPTH * 0.45 },
  { name: "Stairs", x: 0, y: 0, w: 7, h: DEPTH },
];
export const CORRIDOR_RECT = { x: 7, y: DEPTH, w: PLATE.w - 7, h: CORRIDOR };

/** A rectangle in a unit's frame → its four corners on the plate. */
export const corners = (unit, { u, v, w, d }) => [unit.toPlate(u, v), unit.toPlate(u + w, v), unit.toPlate(u + w, v + d), unit.toPlate(u, v + d)];
/** A unit's outline on the plate, balconies included (for its hotspot). */
export function outline(unit) {
  const pts = [];
  const b = [...unit.balconies].sort((a, c) => a.u - c.u);
  pts.push(unit.toPlate(0, 0));
  for (const r of b) pts.push(unit.toPlate(r.u, 0), unit.toPlate(r.u, r.v), unit.toPlate(r.u + r.w, r.v), unit.toPlate(r.u + r.w, 0));
  pts.push(unit.toPlate(unit.w, 0), unit.toPlate(unit.w, DEPTH), unit.toPlate(0, DEPTH));
  return pts;
}
/** Indoor area in m² (balconies not counted). */
export const area = (unit) => unit.w * DEPTH;
export const SQFT = 10.7639;

// ── As a floor in the shared format (geom.mjs) ─────────────────────────────
const MARGIN = 3;
const dims = (w, d) => `${w.toFixed(1)} × ${d.toFixed(1)} m`;

function toFloorUnit(u) {
  const P = u.toPlate;
  const along = unit(sub(P(1, 0), P(0, 0))), out = unit(sub(P(0, 0), P(0, 1))); // +u; towards the façade
  const rooms = [], items = [], boxes = [];
  const backTop = Math.min(...u.rooms.filter((r) => r.v > 0 && r.kind !== "hall").map((r) => r.v));
  for (const r of u.rooms) {
    const front = r.v === 0;
    const labelV = ["living", "studio"].includes(r.kind) ? 1.4 : r.kind === "dining" ? 0.28 : r.d / 2;
    rooms.push({ name: r.name, kind: r.kind, poly: corners(u, r), label: r.w < 1.5 ? undefined : P(r.u + r.w / 2, r.v + labelV), dims: dims(r.w, r.d), compact: r.w < 2.6 || r.d < 3 || r.kind === "dining" });
    if (r.kind === "hall") continue;
    // Its back wall: the hall for front rooms, the corridor for the rest.
    const door = u.doors.find((d) => d.w < 1.5 && d.u > r.u && d.u < r.u + r.w && (front ? d.v === r.v + r.d : d.v === r.v || d.v === r.v + r.d));
    const f = furnish(r, { o: P(r.u + r.w / 2, r.v + r.d), n: out, t: along, w: r.w, d: r.d }, door && door.u - (r.u + r.w / 2));
    items.push(...f.items); boxes.push(...f.boxes);
  }
  const balconies = u.balconies.map((b) => {
    const f = furnish(b, { o: P(b.u + b.w / 2, 0), n: out, t: along, w: b.w, d: BALCONY });
    items.push(...f.items); boxes.push(...f.boxes);
    return { poly: corners(u, b), rail: [P(b.u, 0), P(b.u, -BALCONY), P(b.u + b.w, -BALCONY), P(b.u + b.w, 0)] };
  });
  // Walls: every room edge, merged, with the doors (and the façade glazing) cut out.
  const H = new Map(), V = new Map();
  const push = (m, k, a, b) => { const key = Math.round(k * 1000) / 1000; if (!m.has(key)) m.set(key, []); m.get(key).push([a, b]); };
  for (const r of u.rooms) {
    push(H, r.v, r.u, r.u + r.w); push(H, r.v + r.d, r.u, r.u + r.w);
    push(V, r.u, r.v, r.v + r.d); push(V, r.u + r.w, r.v, r.v + r.d);
  }
  const walls = [], glass = u.windows.map((w) => ({ a: P(w.u, 0), b: P(w.u + w.w, 0) }));
  for (const [v, list] of H) {
    const outer = v === 0 || v === DEPTH;
    const gaps = v === 0 ? u.windows.map((w) => [w.u, w.u + w.w]) : u.doors.filter((d) => Math.abs(d.v - v) < 1e-3).map((d) => [d.u - d.w / 2, d.u + d.w / 2]);
    for (const [a, b] of spans(list, gaps)) walls.push({ a: P(a, v), b: P(b, v), t: outer ? 0.125 : 0.05, outer });
  }
  for (const [x, list] of V) {
    const outer = x === 0 || Math.abs(x - u.w) < 1e-3;
    for (const [a, b] of spans(list)) walls.push({ a: P(x, a), b: P(x, b), t: outer ? 0.125 : 0.05, outer });
  }
  // Each door swings into the room it serves: the front rooms, the entry (front door), else the room behind the hall.
  const doors = u.doors.map((d) => ({ at: P(d.u, d.v), along, into: mul(out, d.main || d.v <= FRONT + 1e-3 ? 1 : -1), w: d.w, t: d.main ? 0.125 : 0.05 }));
  const main = u.doors.find((d) => d.main);
  const sqft = Math.round(area(u) * SQFT).toLocaleString("en-US");
  return {
    id: u.id, n: u.n, type: u.type, face: out, sqft: Math.round(area(u) * SQFT), outline: outline(u), rooms, balconies, walls, glass, doors, items, boxes,
    tag: { at: P(main.u, DEPTH + 0.75), text: `${u.id} · ${u.type === "suite" ? "Suite" : u.type.toUpperCase()} · ${sqft} sq ft` },
  };
}

/** Mistral Reference 2's typical floor, ready to draw and model. */
export const SLAB_FLOOR = {
  box: { x: -MARGIN, y: -BALCONY - MARGIN, w: PLATE.w + 2 * MARGIN, h: PLATE.h + 2 * BALCONY + 2 * MARGIN + 1 },
  plate: [[0, 0], [PLATE.w, 0], [PLATE.w, PLATE.h], [0, PLATE.h]],
  corridor: [[0, DEPTH], [PLATE.w, DEPTH], [PLATE.w, DEPTH + CORRIDOR], [0, DEPTH + CORRIDOR]],
  core: CORE.map((c) => ({ name: c.name, kind: c.name.toLowerCase(), poly: [[c.x, c.y], [c.x + c.w, c.y], [c.x + c.w, c.y + c.h], [c.x, c.y + c.h]] })),
  title: "MISTRAL · TYPICAL FLOOR",
  subtitle: "Floors 33–40 · 8 apartments · drawn for the Maserati Island POC",
  units: UNITS.map(toFloorUnit),
};
