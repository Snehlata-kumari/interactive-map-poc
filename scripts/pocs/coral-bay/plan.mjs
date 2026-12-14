/**
 * Coral Bay floor plans, drawn from one geometry so the drawing, the unit
 * outlines (image percent) and the areas always agree.
 *
 * A floor is a rectangle `w` × `d` metres: back units (city side) at the top,
 * a corridor, front units (sea side) below with a balcony strip along the sea.
 * Each unit is split into rooms by its type; rooms get a fill, a label with
 * their size, and simple furniture.
 */

export const PX = 40; // pixels per metre
export const MARGIN = 120;
const BALCONY = 2.4; // m, along the sea facade
const CORRIDOR = 2.2;

const FILL = { living: "#f6efe4", bed: "#efe6d8", wet: "#e4edf3", kitchen: "#e9eef2", terrace: "#e8f1ec", core: "#d9dde2", corridor: "#eceef1" };

/** Rooms of a unit as fractions of its width (cols) in its outer band (by the facade) and inner band. */
const LAYOUTS = {
  studio: { outer: [["Studio", "living", 1]], inner: [["Kitchenette", "kitchen", 0.5], ["Bath", "wet", 0.5]], split: 0.62 },
  "1br": { outer: [["Living", "living", 0.6], ["Kitchen", "kitchen", 0.4]], inner: [["Bedroom", "bed", 0.62], ["Bath", "wet", 0.38]], split: 0.52 },
  "2br": { outer: [["Living & Dining", "living", 0.62], ["Kitchen", "kitchen", 0.38]], inner: [["Master Bedroom", "bed", 0.42], ["Bath", "wet", 0.18], ["Bedroom 2", "bed", 0.4]], split: 0.5 },
  "3br": { outer: [["Living & Dining", "living", 0.55], ["Kitchen", "kitchen", 0.2], ["Bedroom 3", "bed", 0.25]], inner: [["Master Bedroom", "bed", 0.4], ["Bath", "wet", 0.2], ["Bedroom 2", "bed", 0.4]], split: 0.52 },
  penthouse: {
    outer: [["Living & Dining", "living", 0.5], ["Kitchen", "kitchen", 0.2], ["Bedroom 3", "bed", 0.3]],
    inner: [["Master Suite", "bed", 0.42], ["Bath", "wet", 0.18], ["Bedroom 2", "bed", 0.4]],
    split: 0.5,
  },
};

/** The units of a floor, from a building's spec: [type, width] per side. */
export function floorUnits(spec, penthouse) {
  const units = [];
  const back = spec.d / 2 - CORRIDOR / 2, front0 = back + CORRIDOR;
  const rows = penthouse ? spec.penthouse : spec.typical;
  let x = 0;
  for (const [type, w] of rows.back) {
    if (type === "core") { x += w; continue; }
    units.push({ type, side: "back", x0: x, x1: x + w, y0: 0, y1: back });
    x += w;
  }
  x = 0;
  for (const [type, w] of rows.front) {
    if (type === "core") { x += w; continue; }
    units.push({ type, side: "front", x0: x, x1: x + w, y0: penthouse && rows.fullDepth ? 0 : front0, y1: spec.d });
    x += w;
  }
  return units;
}

const esc = (s) => s.replace(/&/g, "&amp;");

/** Rooms of a unit in metres: [{ name, kind, x0, y0, x1, y1 }]. */
function rooms(u) {
  const L = LAYOUTS[u.type];
  const out = [];
  const depth = u.y1 - u.y0;
  // The outer band is along the unit's facade: the sea (bottom) for front units, the city (top) for back ones.
  const front = u.side === "front";
  const usable0 = front ? u.y0 : u.y0, usable1 = front ? u.y1 - BALCONY : u.y1;
  const d = usable1 - usable0, outerD = d * L.split;
  const band = (list, y0, y1) => {
    let x = u.x0;
    for (const [name, kind, f] of list) {
      const w = (u.x1 - u.x0) * f;
      out.push({ name, kind, x0: x, y0, x1: x + w, y1 });
      x += w;
    }
  };
  if (front) { band(L.inner, usable0, usable1 - outerD); band(L.outer, usable1 - outerD, usable1); }
  else { band(L.outer, usable0, usable0 + outerD); band(L.inner, usable0 + outerD, usable1); }
  if (front) out.push({ name: "Balcony", kind: "terrace", x0: u.x0, y0: u.y1 - BALCONY, x1: u.x1, y1: u.y1 });
  void depth;
  return out;
}

/** Area of a unit in m²: interior and balcony. */
export function unitAreas(u) {
  const rs = rooms(u);
  const a = (r) => (r.x1 - r.x0) * (r.y1 - r.y0);
  const balcony = rs.filter((r) => r.kind === "terrace").reduce((s, r) => s + a(r), 0);
  const interior = rs.filter((r) => r.kind !== "terrace").reduce((s, r) => s + a(r), 0);
  return { interior: +interior.toFixed(1), balcony: +balcony.toFixed(1) };
}

function furniture(r) {
  const X = (m) => MARGIN + m * PX, Y = (m) => MARGIN + m * PX;
  const w = r.x1 - r.x0, h = r.y1 - r.y0, cx = (r.x0 + r.x1) / 2, cy = r.kind === "terrace" ? (r.y0 + r.y1) / 2 : r.y0 + h * 0.62;
  const s = [];
  const rect = (x, y, rw, rh, extra = "") => s.push(`<rect x="${X(x)}" y="${Y(y)}" width="${rw * PX}" height="${rh * PX}" rx="6" fill="#fff" stroke="#8a8f98" stroke-width="2" ${extra}/>`);
  if (r.kind === "bed" && w > 2.6 && h > 2.6) {
    const bw = Math.min(1.8, w * 0.5), bl = Math.min(2.1, h * 0.6);
    rect(cx - bw / 2, cy - bl / 2 + 0.3, bw, bl);
    rect(cx - bw / 2 + 0.15, cy - bl / 2 + 0.45, bw / 2 - 0.25, 0.45);
    rect(cx + 0.1, cy - bl / 2 + 0.45, bw / 2 - 0.25, 0.45);
  } else if (r.kind === "living" && w > 3 && h > 2.5) {
    rect(cx - Math.min(1.4, w * 0.3), r.y1 - 1.4, Math.min(2.8, w * 0.6), 0.9);
    rect(cx - 0.6, cy - 0.7, 1.2, 0.7);
    if (/Dining/.test(r.name) && w > 4.5) s.push(`<circle cx="${X(r.x0 + w * 0.25)}" cy="${Y(cy)}" r="${0.6 * PX}" fill="#fff" stroke="#8a8f98" stroke-width="2"/>`);
  } else if (r.kind === "kitchen" && w > 1.6) {
    rect(r.x0 + 0.2, r.y1 - 0.8, w - 0.4, 0.6);
  } else if (r.kind === "wet" && w > 1.4 && h > 1.6) {
    rect(r.x0 + 0.2, r.y1 - 0.95, Math.min(1.7, w - 0.4), 0.75);
    s.push(`<circle cx="${X(r.x1 - 0.55)}" cy="${Y(r.y1 - 0.6)}" r="${0.3 * PX}" fill="#fff" stroke="#8a8f98" stroke-width="2"/>`);
  } else if (r.kind === "terrace" && w > 3) {
    for (let x = r.x0 + 1; x < r.x1 - 1.2; x += 3.2) s.push(`<circle cx="${X(x + 0.4)}" cy="${Y(cy)}" r="${0.35 * PX}" fill="#fff" stroke="#8a8f98" stroke-width="2"/>`);
  }
  return s.join("");
}

/** The floor plan SVG (and the size in px). */
export function floorSvg(spec, units, title) {
  const W = spec.w * PX + 2 * MARGIN, H = spec.d * PX + 2 * MARGIN + 60;
  const X = (m) => MARGIN + m * PX, Y = (m) => MARGIN + m * PX;
  const p = [];
  p.push(`<rect width="${W}" height="${H}" fill="#fbfaf7"/>`);
  // Slab, corridor and core.
  p.push(`<rect x="${X(0)}" y="${Y(0)}" width="${spec.w * PX}" height="${spec.d * PX}" fill="${FILL.corridor}"/>`);
  for (const [x0, w] of spec.cores) p.push(`<rect x="${X(x0)}" y="${Y(0)}" width="${w * PX}" height="${(spec.d / 2 - CORRIDOR / 2) * PX}" fill="${FILL.core}"/>`, ...[0, 1].map((k) => `<rect x="${X(x0 + 0.6 + k * 2.1)}" y="${Y(1)}" width="${1.7 * PX}" height="${1.8 * PX}" fill="#fff" stroke="#6b7280" stroke-width="3"/><path d="M${X(x0 + 0.6 + k * 2.1)} ${Y(1)} l${1.7 * PX} ${1.8 * PX} M${X(x0 + 2.3 + k * 2.1)} ${Y(1)} l${-1.7 * PX} ${1.8 * PX}" stroke="#9ca3af" stroke-width="2"/>`), `<text x="${X(x0 + w / 2)}" y="${Y(4.4)}" font-size="26" text-anchor="middle" fill="#6b7280" font-family="Helvetica, Arial">LIFTS</text>`, ...Array.from({ length: 7 }, (_, i) => `<line x1="${X(x0 + 0.6)}" y1="${Y(5.4 + i * 0.55)}" x2="${X(x0 + w - 0.6)}" y2="${Y(5.4 + i * 0.55)}" stroke="#9ca3af" stroke-width="2"/>`));
  for (const u of units) {
    for (const r of rooms(u)) {
      p.push(`<rect x="${X(r.x0)}" y="${Y(r.y0)}" width="${(r.x1 - r.x0) * PX}" height="${(r.y1 - r.y0) * PX}" fill="${FILL[r.kind]}" stroke="#4b5563" stroke-width="3"/>`);
      p.push(furniture(r));
      const w = r.x1 - r.x0, h = r.y1 - r.y0;
      if (w > 1.5 && h > 1.2) {
        const fs = w > 3 ? 24 : 18;
        // Name and size at the top of the room, clear of the furniture below.
        const ty = r.kind === "terrace" ? Y(r.y0 + h / 2) + 8 : Y(r.y0) + 34;
        p.push(`<text x="${X(r.x0 + w / 2)}" y="${ty}" font-size="${fs}" font-weight="600" text-anchor="middle" fill="#374151" font-family="Helvetica, Arial">${esc(r.name)}</text>`);
        if (r.kind !== "terrace") p.push(`<text x="${X(r.x0 + w / 2)}" y="${ty + fs + 2}" font-size="${fs - 4}" text-anchor="middle" fill="#6b7280" font-family="Helvetica, Arial">${w.toFixed(1)} × ${h.toFixed(1)} m</text>`);
      }
    }
    // The unit's outline, heavier.
    p.push(`<rect x="${X(u.x0)}" y="${Y(u.y0)}" width="${(u.x1 - u.x0) * PX}" height="${(u.y1 - u.y0) * PX}" fill="none" stroke="#111827" stroke-width="7"/>`);
  }
  // Outer walls, glazing along the sea, labels.
  p.push(`<rect x="${X(0)}" y="${Y(0)}" width="${spec.w * PX}" height="${spec.d * PX}" fill="none" stroke="#111827" stroke-width="12"/>`);
  p.push(`<line x1="${X(0)}" y1="${Y(spec.d)}" x2="${X(spec.w)}" y2="${Y(spec.d)}" stroke="#7dd3fc" stroke-width="8"/>`);
  p.push(`<text x="${W / 2}" y="${Y(spec.d) + 70}" font-size="30" letter-spacing="8" text-anchor="middle" fill="#0e7490" font-family="Helvetica, Arial">THE SEA</text>`);
  p.push(`<text x="${W / 2}" y="${MARGIN - 50}" font-size="30" letter-spacing="8" text-anchor="middle" fill="#64748b" font-family="Helvetica, Arial">CITY VIEW</text>`);
  p.push(`<text x="${MARGIN}" y="${H - 30}" font-size="24" fill="#94a3b8" font-family="Helvetica, Arial">${esc(title)} · indicative layout, not to scale</text>`);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${p.join("")}</svg>`, size: [W, H] };
}

/** A unit's outline in image percent of its floor plan. */
export function unitPct(spec, u) {
  const W = spec.w * PX + 2 * MARGIN, H = spec.d * PX + 2 * MARGIN + 60;
  const px = (m) => ((MARGIN + m * PX) / W) * 100, py = (m) => ((MARGIN + m * PX) / H) * 100;
  const r = (n) => +n.toFixed(2);
  return [[r(px(u.x0)), r(py(u.y0))], [r(px(u.x1)), r(py(u.y0))], [r(px(u.x1)), r(py(u.y1))], [r(px(u.x0)), r(py(u.y1))]];
}

/** The pixel box of a unit (for cropping its own plan), with a margin. */
export function unitBox(spec, u, pad = 0.8) {
  const W = spec.w * PX + 2 * MARGIN, H = spec.d * PX + 2 * MARGIN + 60;
  const left = Math.max(0, Math.round(MARGIN + (u.x0 - pad) * PX)), top = Math.max(0, Math.round(MARGIN + (u.y0 - pad) * PX));
  const right = Math.min(W, Math.round(MARGIN + (u.x1 + pad) * PX)), bottom = Math.min(H, Math.round(MARGIN + (u.y1 + pad) * PX));
  return { left, top, width: right - left, height: bottom - top };
}
