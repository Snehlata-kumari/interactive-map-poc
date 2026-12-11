/**
 * Mistral Reference 1's floors (the oval tower of the 360° view), in the
 * shared plan format (geom.mjs): four apartments round a central core, each a
 * slice of the oval between two plan angles, as the 360° view's units are
 * (lib/orbit.mjs: plan point (cos ψ, ratio·sin ψ)). The unit mix changes up
 * the tower (BANDS, as MIX in specs/maserati-island.mjs), and so do the
 * angles each apartment takes; floors.mjs writes those angles back to the
 * 360° units' slots, so the building and the plans agree.
 *
 * Rings out from the centre (fractions of the oval): core, corridor, a ring
 * of services (kitchen, entry, baths), a hall, a ring of rooms on the façade,
 * balconies past it.
 */
import { add, furnish, len, mul, sub, unit as norm } from "./geom.mjs";

const A = 24; // half-width (m) across the face seen at angle 0
export const RATIO = 0.6;
const B = A * RATIO;
const S = { core: 0.3, corridor: 0.4, back: 0.6, hall: 0.68, face: 1, balcony: 1.08 };
const STEP = 2; // degrees per straight piece of a curved wall
const MARGIN = 3;

/** Floor bands, top down: [first floor, last floor, [[type, plan degrees] …] from angle 0]. */
export const BANDS = [
  [36, 40, [["4br", 90], ["4br", 90], ["4br", 90], ["4br", 90]]],
  [28, 35, [["3br", 105], ["2br", 75], ["3br", 105], ["2br", 75]]],
  [12, 27, [["2br", 100], ["1br", 80], ["2br", 100], ["suite", 80]]],
  [1, 11, [["1br", 105], ["suite", 75], ["1br", 105], ["suite", 75]]],
];

/** Rooms per type: front ring and back ring, as [name, share of the angle, kind]. */
const LAYOUTS = {
  "4br": {
    front: [["Living", 3, "living"], ["Master bedroom", 1.7, "master"], ["Bedroom 2", 1.3, "bedroom"], ["Bedroom 3", 1.3, "bedroom"], ["Bedroom 4", 1.3, "bedroom"]],
    back: [["Kitchen", 1.6, "kitchen"], ["Dining", 1.3, "dining"], ["Entry", 1, "entry"], ["Bath", 0.9, "bath"], ["Bath 2", 0.9, "bath"], ["En-suite", 0.9, "bath"]],
  },
  "3br": {
    front: [["Living", 3, "living"], ["Master bedroom", 1.7, "master"], ["Bedroom 2", 1.3, "bedroom"], ["Bedroom 3", 1.3, "bedroom"]],
    back: [["Kitchen", 1.6, "kitchen"], ["Dining", 1.3, "dining"], ["Entry", 1, "entry"], ["Bath", 1, "bath"], ["En-suite", 1, "bath"]],
  },
  "2br": { front: [["Living", 2.6, "living"], ["Master bedroom", 1.6, "master"], ["Bedroom", 1.3, "bedroom"]], back: [["Kitchen", 1.6, "kitchen"], ["Entry", 1, "entry"], ["Bath", 1, "bath"], ["En-suite", 1, "bath"]] },
  "1br": { front: [["Living", 2.2, "living"], ["Bedroom", 1.6, "master"]], back: [["Kitchen", 1.5, "kitchen"], ["Entry", 1, "entry"], ["Bath", 1, "bath"]] },
  suite: { front: [["Studio", 1, "studio"]], back: [["Kitchenette", 1.4, "kitchen"], ["Entry", 1, "entry"], ["Bath", 1, "bath"]] },
};
const BALCONY_KINDS = ["living", "master", "studio"];
const SQFT = 10.7639;

const RAD = Math.PI / 180;
/** Plan point at angle a (degrees) on the oval scaled by s. */
const P = (a, s) => [s * A * Math.cos(a * RAD), s * B * Math.sin(a * RAD)];
const radial = (a) => norm([A * Math.cos(a * RAD), B * Math.sin(a * RAD)]);
const tangent = (a) => norm([-A * Math.sin(a * RAD), B * Math.cos(a * RAD)]);
/** Metres per degree along the oval at scale s. */
const speed = (a, s) => s * len([-A * Math.sin(a * RAD), B * Math.cos(a * RAD)]) * RAD;
const arc = (a0, a1, s) => {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / STEP));
  return Array.from({ length: n + 1 }, (_, i) => P(a0 + ((a1 - a0) * i) / n, s));
};
const sector = (a0, a1, s0, s1) => [...arc(a0, a1, s1), ...arc(a1, a0, s0)];
/** Pieces of the arc at s from a0 to a1, minus angular `gaps`. */
function arcWalls(s, a0, a1, gaps, t, outer) {
  let parts = [[a0, a1]];
  for (const [g0, g1] of gaps) parts = parts.flatMap(([p, q]) => (g1 <= p || g0 >= q ? [[p, q]] : [[p, g0], [g1, q]].filter(([x, y]) => y - x > 0.1)));
  return parts.flatMap(([p, q]) => {
    const pts = arc(p, q, s);
    return pts.slice(1).map((b, i) => ({ a: pts[i], b, t, outer }));
  });
}
/** A door at angle a on ring s, w metres wide, as an angular gap and a door. */
const doorAt = (a, s, w, into, t = 0.05) => ({ gap: [a - w / 2 / speed(a, s), a + w / 2 / speed(a, s)], door: { at: P(a, s), along: tangent(a), into, w, t } });

/** Splits [a0, a1] by shares. */
function split(parts, a0, a1) {
  const sum = parts.reduce((x, p) => x + p[1], 0);
  let at = a0;
  return parts.map(([name, share, kind]) => {
    const r = { name, kind, a0: at, a1: at + ((a1 - a0) * share) / sum };
    at = r.a1;
    return r;
  });
}

function makeUnit(n, type, a0, a1) {
  const L = LAYOUTS[type];
  const front = split(L.front, a0, a1).map((r) => ({ ...r, s0: S.hall, s1: S.face }));
  const back = split(L.back, a0, a1).map((r) => ({ ...r, s0: S.corridor, s1: S.back }));
  const rooms = [], items = [], boxes = [], walls = [], doors = [], glass = [], balconies = [];
  const gaps = { [S.corridor]: [], [S.back]: [], [S.hall]: [] };
  const door = (a, s, w, into, t) => { const d = doorAt(a, s, w, into, t); gaps[s].push(d.gap); doors.push(d.door); return d.door; };
  const frameOf = (r) => {
    const am = (r.a0 + r.a1) / 2, o = P(am, r.s0), nrm = radial(am), d = len(sub(P(am, r.s1), o));
    const sw = r.s0 + (r.s1 - r.s0) * 0.35;
    // A long curved room bends away from its chord: furniture keeps to the middle 7 m.
    return { o, n: nrm, t: tangent(am), w: Math.min(7, len(sub(P(r.a1, sw), P(r.a0, sw)))), d, am };
  };
  const dims = (fr) => `≈ ${fr.w.toFixed(1)} × ${fr.d.toFixed(1)} m`;

  for (const r of [...front, ...back]) {
    const fr = frameOf(r), isFront = r.s0 === S.hall, wide = ["living", "kitchen", "dining"].includes(r.kind);
    // Its door: on the hall; wide openings for the day rooms, else near one end.
    let dr;
    if (r.kind === "entry") {
      dr = door(fr.am, S.corridor, 1, radial(fr.am), 0.125); // the front door
      door(fr.am, S.back, Math.min(1.6, fr.w - 0.4), radial(fr.am)); // open onto the hall
    } else {
      const da = wide ? fr.am : r.a1 - 0.6 / speed(r.a1, isFront ? S.hall : S.back);
      dr = door(da, isFront ? S.hall : S.back, wide ? Math.min(2.4, fr.w - 0.6) : 0.8, mul(radial(da), isFront ? 1 : -1));
    }
    const lateral = (dr.at[0] - fr.o[0]) * fr.t[0] + (dr.at[1] - fr.o[1]) * fr.t[1];
    const f = furnish(r, fr, dr.w < 1.5 ? lateral : undefined);
    items.push(...f.items); boxes.push(...f.boxes);
    const labelV = r.kind === "living" || r.kind === "studio" ? fr.d - 1.4 : r.kind === "dining" ? fr.d - 0.3 : fr.d / 2;
    rooms.push({ name: r.name, kind: r.kind, poly: sector(r.a0, r.a1, r.s0, r.s1), label: add(fr.o, mul(fr.n, labelV)), dims: dims(fr), compact: fr.w < 2.6 || r.kind === "dining" });
    if (isFront) {
      // Façade glass across the room, a pier at each end.
      const e = 0.3 / speed(r.a0, S.face);
      const pts = arc(r.a0 + e, r.a1 - e, S.face);
      glass.push(...pts.slice(1).map((b, i) => ({ a: pts[i], b })));
      walls.push(...arcWalls(S.face, r.a0, r.a0 + e, [], 0.125, true), ...arcWalls(S.face, r.a1 - e, r.a1, [], 0.125, true));
      if (BALCONY_KINDS.includes(r.kind)) {
        const m = 0.15 / speed(r.a0, S.face);
        const b = { a0: r.a0 + m, a1: r.a1 - m };
        const rail = [P(b.a0, S.face), ...arc(b.a0, b.a1, S.balcony), P(b.a1, S.face)];
        balconies.push({ poly: sector(b.a0, b.a1, S.face, S.balcony), rail, a0: b.a0, a1: b.a1 });
        const bfr = { o: P((b.a0 + b.a1) / 2, S.face), n: radial((b.a0 + b.a1) / 2), t: tangent((b.a0 + b.a1) / 2), w: Math.min(3.5, len(sub(P(b.a1, S.face), P(b.a0, S.face)))), d: len(sub(P((b.a0 + b.a1) / 2, S.balcony), P((b.a0 + b.a1) / 2, S.face))) };
        const bf = furnish({ kind: "balcony" }, bfr);
        items.push(...bf.items); boxes.push(...bf.boxes);
      }
    }
  }
  rooms.push({ name: "Hall", kind: "hall", poly: sector(a0, a1, S.back, S.hall) });
  // Curved walls (doors cut out), then the straight ones between rooms and between units.
  walls.push(...arcWalls(S.corridor, a0, a1, gaps[S.corridor], 0.125, true), ...arcWalls(S.back, a0, a1, gaps[S.back], 0.05, false), ...arcWalls(S.hall, a0, a1, gaps[S.hall], 0.05, false));
  for (const r of front.slice(1)) walls.push({ a: P(r.a0, S.hall), b: P(r.a0, S.face), t: 0.05 });
  for (const r of back.slice(1)) walls.push({ a: P(r.a0, S.corridor), b: P(r.a0, S.back), t: 0.05 });
  for (const a of [a0, a1]) walls.push({ a: P(a, S.corridor), b: P(a, S.face), t: 0.125, outer: true });

  // Outline: the façade, stepping out round each balcony.
  const outline = [];
  let at = a0;
  for (const b of balconies) { outline.push(...arc(at, b.a0, S.face), ...arc(b.a0, b.a1, S.balcony)); at = b.a1; }
  outline.push(...arc(at, a1, S.face), ...arc(a1, a0, S.corridor));
  const am = (a0 + a1) / 2;
  const sqft = Math.round(((a1 - a0) / 360) * Math.PI * A * B * (S.face ** 2 - S.corridor ** 2) * SQFT);
  const id = String(n).padStart(2, "0");
  return {
    id, n, type, a0, a1, sqft, face: radial(am), outline, rooms, walls, glass, doors, items, boxes,
    balconies: balconies.map(({ poly, rail }) => ({ poly, rail })),
    tag: { at: P(am, (S.core + S.corridor) / 2 + 0.005), text: `${id} · ${type === "suite" ? "Suite" : type.toUpperCase()}` },
  };
}

/** The floor plan of one band (BANDS[i]). */
export function ovalFloor(band) {
  const [from, to, mix] = band;
  let a = 0;
  const units = mix.map(([type, deg], i) => { const u = makeUnit(i + 1, type, a, a + deg); a += deg; return u; });
  const c = S.core;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const ext = { x: A * S.balcony + MARGIN, y: B * S.balcony + MARGIN };
  return {
    box: { x: -ext.x, y: -ext.y, w: 2 * ext.x, h: 2 * ext.y + 1.5 },
    plate: arc(0, 360, S.face).slice(0, -1),
    corridor: arc(0, 360, S.corridor).slice(0, -1),
    core: [
      { name: "Core", kind: "shaft", poly: arc(0, 360, c).slice(0, -1) },
      { name: "Lifts", kind: "lifts", poly: rect(-5.4, -2.3, 0.8, 0) },
      { name: "Services", kind: "services", poly: rect(-5.4, 0.3, 0.8, 2.6) },
      { name: "Stairs", kind: "stairs", poly: rect(1.2, -2.6, 5.2, 2.6) },
    ],
    title: `MISTRAL · FLOORS ${from}–${to}`,
    subtitle: `${mix.length} apartments per floor · drawn for the Maserati Island POC`,
    units,
  };
}
