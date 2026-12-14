/**
 * The UAE POC's 6-bedroom villa plan: an original, indicative layout drawn
 * for the demo (it replaces the developer's own plan, which is client data).
 * Ground and first floor side by side, rooms in plan metres (x right, y
 * down, the street at the bottom), drawn like the other POCs' plans.
 *
 *   import { villaPlan } from "./villa-plan.mjs"  →  { svg, size, floors }
 *
 * `floors[i].box` is each floor's drawing in image percent (the plan
 * scene's Ground / First Floor outlines).
 */
const W = 3780, H = 2835, M = 52; // canvas px, px per metre
const PLOT = { w: 32, h: 31 };
const PANELS = [{ x: 190, title: "Ground Floor" }, { x: 2000, title: "First Floor" }].map((p) => ({ ...p, y: 330 }));
const INK = "#2b2a28", LINE = "#8a8378", FONT = `font-family="DejaVu Sans, Arial, sans-serif"`;
const FILL = { living: "#f5efe4", bed: "#f3ede2", wet: "#e9eef1", service: "#eeebe5", hall: "#f7f5f1", stair: "#e3dfd8", garage: "#e7e4de", balcony: "#e6e0d6" };

// [name, kind, x0, y0, x1, y1]; the house is x 4–28, y 6–22.
const GROUND = [
  ["Living Room", "living", 4, 6, 13, 14], ["Dining", "living", 13, 6, 19, 11], ["Kitchen", "service", 19, 6, 24, 11],
  ["Pantry", "service", 24, 6, 28, 8.5], ["Laundry", "service", 24, 8.5, 28, 10.5], ["Maid's Room", "bed", 24, 10.5, 28, 14],
  ["Hall", "hall", 13, 11, 24, 14], ["Maid's Bath", "wet", 24, 14, 28, 16], ["Majlis", "living", 4, 14, 12, 22],
  ["Entrance", "hall", 12, 14, 17, 22], ["Stairs", "stair", 17, 14, 21, 19], ["Powder", "wet", 17, 19, 21, 22], ["Store", "service", 21, 14, 24, 16],
  ["Guest Bedroom", "bed", 21, 16, 26, 22], ["Bath", "wet", 26, 16, 28, 19], ["Dressing", "service", 26, 19, 28, 22],
  ["Garage", "garage", 4, 23.5, 12, 29.5],
];
const FIRST = [
  ["Master Bedroom", "bed", 4, 6, 11, 13], ["Dressing", "service", 4, 13, 7.5, 17], ["Master Bath", "wet", 7.5, 13, 11, 17],
  ["Balcony", "balcony", 4, 17, 11, 21], ["Bedroom 2", "bed", 11, 6, 16.5, 12], ["Bedroom 3", "bed", 16.5, 6, 22, 12],
  ["Bedroom 4", "bed", 22, 6, 28, 12], ["Corridor", "hall", 11, 12, 28, 14], ["Bath 2", "wet", 11, 14, 14, 17.5],
  ["Bath 3", "wet", 14, 14, 17, 17.5], ["Study", "living", 11, 17.5, 17, 21], ["Stairs", "stair", 17, 14, 21, 19],
  ["Linen", "service", 17, 19, 21, 21], ["Bath 4", "wet", 21, 14, 24, 17.5], ["Bath 5", "wet", 21, 17.5, 24, 21], ["Bedroom 5", "bed", 24, 14, 28, 21],
];
// Door openings: [x, y, "h" | "v" (wall direction), width].
const DOORS = [
  [[14.5, 22, "h", 1.6], [12, 18, "v", 1], [17, 17.5, "v", 1], [17, 20.5, "v", 0.8], [21, 18, "v", 0.9], [22.5, 14, "h", 0.8], [26, 17.5, "v", 0.8], [26, 20.5, "v", 0.8],
   [16, 11, "h", 1.4], [21.5, 11, "h", 0.9], [24, 12.5, "v", 0.9], [26, 14, "h", 0.8], [13, 12.5, "v", 1.4], [24, 7.2, "v", 0.8], [24, 9.5, "v", 0.8]],
  [[11, 12.8, "v", 0.9], [7, 13, "h", 0.8], [9, 13, "h", 0.8], [13.5, 12, "h", 0.9], [19, 12, "h", 0.9], [25, 12, "h", 0.9], [12.5, 14, "h", 0.8],
   [15.5, 14, "h", 0.8], [22.5, 14, "h", 0.8], [19, 19, "h", 0.9], [24, 19, "v", 0.8], [24, 15, "v", 0.9], [17, 18.3, "v", 0.9], [7.5, 17, "h", 1.4]],
];

const f = (n) => Math.round(n * 100) / 100;
const rect = (x0, y0, x1, y1, a) => `<rect x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" ${a}/>`;
const thin = `fill="#fff" stroke="${LINE}" stroke-width="0.03"`;
const text = (x, y, s, size, a = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="middle" ${FONT} ${a.includes("fill=") ? "" : `fill="${INK}"`} ${a}>${s}</text>`;

/** Simple furniture per room, kept clear of the walls. */
function furniture([name, kind, x0, y0, x1, y1]) {
  const cx = (x0 + x1) / 2, w = x1 - x0, h = y1 - y0, o = [];
  if (kind === "bed" && w >= 3.5) {
    const bw = name.startsWith("Master") ? 1.9 : 1.5;
    o.push(rect(cx - bw / 2, y0 + 0.15, cx + bw / 2, y0 + 2.25, thin), rect(cx - bw / 2 + 0.12, y0 + 0.3, cx - 0.06, y0 + 0.65, thin), rect(cx + 0.06, y0 + 0.3, cx + bw / 2 - 0.12, y0 + 0.65, thin));
    o.push(rect(cx - bw / 2 - 0.55, y0 + 0.15, cx - bw / 2 - 0.1, y0 + 0.6, thin), rect(cx + bw / 2 + 0.1, y0 + 0.15, cx + bw / 2 + 0.55, y0 + 0.6, thin));
  }
  if (name === "Study") o.push(rect(cx - 1, y0 + 0.15, cx + 1, y0 + 0.8, thin), rect(cx - 0.25, y0 + 0.95, cx + 0.25, y0 + 1.4, thin));
  if (["Living Room", "Majlis"].includes(name)) {
    const sw = Math.min(w - 1.6, 3.4);
    o.push(rect(cx - sw / 2, y0 + 0.2, cx + sw / 2, y0 + 1.1, thin), rect(cx - 0.6, y0 + 1.6, cx + 0.6, y0 + 2.3, thin));
    if (h > 5) o.push(rect(x0 + 0.2, y0 + 1.4, x0 + 1.1, y1 - 1.4, thin), rect(x1 - 1.1, y0 + 1.4, x1 - 0.2, y1 - 1.4, thin));
  }
  if (name === "Dining") {
    o.push(rect(cx - 1.2, y0 + 1.6, cx + 1.2, y0 + 3.2, thin));
    for (let k = -1; k <= 1; k++) for (const y of [y0 + 1.2, y0 + 3.3]) o.push(rect(cx + k * 0.75 - 0.22, y, cx + k * 0.75 + 0.22, y + 0.35, thin));
  }
  if (name === "Kitchen") o.push(rect(x0 + 0.1, y0 + 0.1, x1 - 0.1, y0 + 0.75, thin), rect(x1 - 0.75, y0 + 0.75, x1 - 0.1, y1 - 1.2, thin));
  if (kind === "wet") {
    o.push(rect(x0 + 0.15, y0 + 0.15, x0 + 0.65, y0 + 0.8, thin)); // WC
    o.push(rect(x1 - 0.7, y0 + 0.15, x1 - 0.15, y0 + 0.75, thin)); // basin
    if (h >= 2.5 && w >= 2.5 && name !== "Powder") o.push(rect(x0 + 0.15, y1 - 1.05, x0 + 1.05, y1 - 0.15, thin)); // shower
  }
  if (kind === "garage") for (const x of [x0 + 1.2, x0 + 4.4]) o.push(rect(x, y0 + 0.8, x + 2, y0 + 5.4, `fill="none" stroke="${LINE}" stroke-width="0.04" rx="0.5"`));
  if (kind === "stair") for (let y = y0 + 0.4; y < y1 - 0.2; y += 0.3) o.push(`<line x1="${f(x0 + 0.2)}" y1="${f(y)}" x2="${f(x1 - 0.2)}" y2="${f(y)}" stroke="${LINE}" stroke-width="0.025"/>`);
  return o.join("");
}

function door([x, y, dir, w]) {
  const gap = dir === "h" ? rect(x - w / 2, y - 0.2, x + w / 2, y + 0.2, `fill="#fff"`) : rect(x - 0.2, y - w / 2, x + 0.2, y + w / 2, `fill="#fff"`);
  if (w > 1.3) return gap; // a wide opening
  const [hx, hy] = dir === "h" ? [x - w / 2, y] : [x, y - w / 2];
  const [ox, oy] = dir === "h" ? [hx, hy - w] : [hx + w, hy];
  const [sx, sy] = dir === "h" ? [x + w / 2, y] : [x, y + w / 2];
  return gap + `<line x1="${f(hx)}" y1="${f(hy)}" x2="${f(ox)}" y2="${f(oy)}" stroke="${INK}" stroke-width="0.05"/><path d="M${f(ox)},${f(oy)} A${w},${w} 0 0 1 ${f(sx)},${f(sy)}" fill="none" stroke="${LINE}" stroke-width="0.025" stroke-dasharray="0.08 0.06"/>`;
}

function floor(rooms, doors, ground) {
  const o = [rect(0, 0, PLOT.w, PLOT.h, `fill="${ground ? "#e4ecd9" : "#eef2e8"}"`)];
  // Garden: trees along the boundary, the pool and terrace behind the house.
  for (const [x, y, r] of [[1.5, 1.5, 1.2], [5, 1.2, 1], [9, 1.5, 1.1], [27, 1.4, 1.2], [30.5, 4, 1], [30.6, 12, 1.1], [30.4, 20, 1], [1.3, 10, 1], [1.4, 18, 1.1], [30.3, 28, 1.2], [20, 29.5, 1]])
    o.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#b9cda3" opacity="${ground ? 0.9 : 0.5}"/>`);
  o.push(rect(14, 1.5, 24, 4.5, `fill="#bfdbe8" stroke="${LINE}" stroke-width="0.04" opacity="${ground ? 1 : 0.5}"`), rect(12.5, 4.5, 25.5, 6, `fill="#ebe6dc" opacity="${ground ? 1 : 0.5}"`));
  o.push(rect(13, 22, 17, PLOT.h, `fill="#e2ddd3"`), rect(4, 29.5, 12, PLOT.h, `fill="#e2ddd3"`)); // paths to the street
  if (!ground) o.push(rect(4, 6, 28, 22, `fill="#dcd8d0"`), text(25, 21, "Roof", 0.4, `fill="${LINE}"`), rect(4, 23.5, 12, 29.5, `fill="#dcd8d0"`), text(8, 26.8, "Garage roof", 0.4, `fill="${LINE}"`));
  for (const r of rooms) o.push(rect(r[2], r[3], r[4], r[5], `fill="${FILL[r[1]]}"`));
  for (const r of rooms) o.push(furniture(r));
  for (const r of rooms) o.push(rect(r[2], r[3], r[4], r[5], `fill="none" stroke="${INK}" stroke-width="${r[1] === "balcony" ? 0.06 : 0.2}"`));
  for (const d of doors) o.push(door(d));
  for (const [name, kind, x0, y0, x1, y1] of rooms) {
    const small = x1 - x0 < 3.2 || y1 - y0 < 2.6, cx = (x0 + x1) / 2, cy = kind === "bed" && x1 - x0 >= 3.5 ? Math.min(y0 + 3.4, y1 - 0.8) : name === "Study" ? y0 + 2.2 : (y0 + y1) / 2;
    if (kind === "stair") { o.push(text(cx, y1 - 0.5, name.toUpperCase(), 0.3, `font-weight="600" fill="${LINE}"`)); continue; }
    o.push(text(cx, cy - 0.05, name.toUpperCase(), small ? 0.22 : 0.3, `font-weight="600"`));
    o.push(text(cx, cy + (small ? 0.26 : 0.34), `${(x1 - x0).toFixed(2)} × ${(y1 - y0).toFixed(2)}`, small ? 0.17 : 0.22, `fill="${LINE}"`));
  }
  return o.join("");
}

export function villaPlan() {
  const parts = PANELS.map((p, i) => {
    const g = floor(i ? FIRST : GROUND, DOORS[i], !i);
    return `<g transform="translate(${p.x},${p.y}) scale(${M})">${g}</g>` +
      `<text x="${p.x}" y="${p.y + PLOT.h * M + 140}" font-size="92" ${FONT} fill="${LINE}">${p.title}</text>`;
  });
  const note = `<text x="${PANELS[0].x}" y="${H - 150}" font-size="40" ${FONT} fill="${LINE}">Indicative layout drawn for this demo, not to scale and not the developer's plan. Rooms and sizes are illustrative.</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#ffffff"/>${parts.join("")}${note}</svg>`;
  const pct = (x, y) => [f(((x) / W) * 100), f(((y) / H) * 100)];
  const floors = PANELS.map((p) => {
    const [x0, y0] = pct(p.x + 4 * M, p.y + 6 * M), [x1, y1] = pct(p.x + 28 * M, p.y + 22 * M);
    return { title: p.title, box: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] };
  });
  return { svg, size: [W, H], floors };
}
