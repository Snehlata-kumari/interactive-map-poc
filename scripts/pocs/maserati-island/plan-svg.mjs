/**
 * Draws a floor (geom.mjs format) as an architectural plan, in SVG with
 * metres as user units: walls, doors and their swing, glazing, balconies,
 * furniture, room names and sizes, the core, a north arrow and a scale bar.
 * `floorSvg(floor)` is the whole floor; `unitSvg(floor, unit)` the same
 * drawing cropped to one apartment, its neighbours washed out.
 */
import { add, centroid, footprint, mul, perp, unit as norm } from "./geom.mjs";

const INK = "#2b2a28", LINE = "#8a8378", PAPER = "#fbfaf7", FONT = `font-family="DejaVu Sans, Arial, sans-serif"`;
const FILL = { living: "#f5efe4", studio: "#f5efe4", master: "#f3ede2", bedroom: "#f3ede2", dining: "#f5efe4", kitchen: "#eef1f2", bath: "#e9eef1", entry: "#f4f2ee", hall: "#f4f2ee", store: "#ece9e3" };
const f = (n) => Math.round(n * 1000) / 1000;
const pts = (p) => p.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
const poly = (p, attrs) => `<polygon points="${pts(p)}" ${attrs}/>`;
const line = (a, b, attrs) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" ${attrs}/>`;
const text = ([x, y], s, size, attrs = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="middle" ${FONT} ${attrs.includes("fill=") ? "" : `fill="${INK}"`} ${attrs}>${s}</text>`;
const thin = `fill="#fff" stroke="${LINE}" stroke-width="0.03"`;

/** Where a furniture item sits: items backed onto a wall stand off it by their depth. */
export const placed = (it) => (it.wall ? { ...it, at: add(it.at, mul(norm(it.face), it.d / 2 + 0.07)) } : it);

function symbol(raw) {
  const it = placed(raw);
  if (it.key === "table") return `<circle cx="${f(it.at[0])}" cy="${f(it.at[1])}" r="${it.w / 2}" ${thin}/>`;
  const out = [poly(footprint(it), thin)];
  const n = norm(it.face), t = perp(n), back = add(it.at, mul(n, -it.d / 2));
  if (it.key === "bed") for (const s of [-1, 1]) out.push(poly(footprint({ at: add(back, add(mul(n, 0.3), mul(t, (s * it.w) / 4))), face: n, w: it.w / 2 - 0.15, d: 0.35 }), thin));
  if (it.key === "sofa") out.push(poly(footprint({ at: add(back, mul(n, 0.14)), face: n, w: it.w - 0.2, d: 0.25 }), thin));
  if (it.key === "stove") for (const s of [-1, 1]) out.push(`<circle cx="${f(it.at[0] + t[0] * s * 0.14)}" cy="${f(it.at[1] + t[1] * s * 0.14)}" r="0.1" ${thin}/>`);
  return out.join("");
}

function door(d) {
  if (d.w > 1.5) return ""; // a wide opening: just the gap
  const hinge = add(d.at, mul(d.along, -d.w / 2)), open = add(hinge, mul(d.into, d.w)), shut = add(d.at, mul(d.along, d.w / 2));
  const sweep = (open[0] - hinge[0]) * (shut[1] - hinge[1]) - (open[1] - hinge[1]) * (shut[0] - hinge[0]) > 0 ? 1 : 0;
  return line(hinge, open, `stroke="${INK}" stroke-width="0.05"`) + `<path d="M${f(open[0])},${f(open[1])} A${d.w},${d.w} 0 0 ${sweep} ${f(shut[0])},${f(shut[1])}" fill="none" stroke="${LINE}" stroke-width="0.025" stroke-dasharray="0.08 0.06"/>`;
}

function drawUnit(u) {
  const out = [];
  for (const b of u.balconies) out.push(poly(b.poly, `fill="#e6e0d6"`), `<polyline points="${pts(b.rail)}" fill="none" stroke="${INK}" stroke-width="0.06"/>`);
  for (const r of u.rooms) out.push(poly(r.poly, `fill="${FILL[r.kind]}"`));
  for (const b of u.boxes) if (b.mat !== "rug" && b.mat !== "glass" && b.y1 > 0.3) out.push(poly(footprint(b), thin));
  for (const it of u.items) out.push(symbol(it));
  for (const w of u.walls) out.push(line(w.a, w.b, `stroke="${INK}" stroke-width="${w.t * 2}" stroke-linecap="square"`));
  for (const g of u.glass) {
    const n = mul(perp(norm([g.b[0] - g.a[0], g.b[1] - g.a[1]])), 0.1);
    out.push(line(g.a, g.b, `stroke="#fff" stroke-width="0.24"`), line(add(g.a, n), add(g.b, n), `stroke="${INK}" stroke-width="0.025"`), line(add(g.a, mul(n, -1)), add(g.b, mul(n, -1)), `stroke="${INK}" stroke-width="0.025"`));
  }
  for (const d of u.doors) out.push(door(d));
  for (const r of u.rooms) {
    if (r.kind === "hall" || !r.label) continue;
    const small = r.compact;
    out.push(text(add(r.label, [0, small ? -0.05 : -0.1]), r.name, small ? 0.24 : 0.3, `font-weight="600"`));
    if (r.dims) out.push(text(add(r.label, [0, small ? 0.25 : 0.32]), r.dims, small ? 0.18 : 0.22, `fill="${LINE}"`));
  }
  if (u.tag) out.push(text(add(u.tag.at, [0, 0.12]), u.tag.text, 0.3, `fill="${LINE}"`));
  return out.join("");
}

function drawCore(c) {
  const out = [poly(c.poly, `fill="#e3dfd8" stroke="${INK}" stroke-width="0.2"`)];
  const xs = c.poly.map((p) => p[0]), ys = c.poly.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (c.kind === "stairs") for (let y = y0 + 0.4; y < y1 - 0.2; y += 0.3) out.push(line([x0 + 0.3, y], [x1 - 0.3, y], `stroke="${LINE}" stroke-width="0.025"`));
  if (c.kind === "lifts") {
    const n = Math.max(1, Math.floor((x1 - x0) / 2.1));
    for (let k = 0; k < n; k++) {
      const x = x0 + 0.3 + k * 2.05, y = y0 + 0.35;
      out.push(poly([[x, y], [x + 1.7, y], [x + 1.7, y + 1.8], [x, y + 1.8]], thin), line([x, y], [x + 1.7, y + 1.8], `stroke="${LINE}" stroke-width="0.025"`), line([x + 1.7, y], [x, y + 1.8], `stroke="${LINE}" stroke-width="0.025"`));
    }
  }
  const at = c.kind === "lifts" ? [(x0 + x1) / 2, Math.min(y1 - 0.15, y0 + 2.6)] : add(centroid(c.poly), [0, 0.1]);
  if (c.kind !== "shaft") out.push(text(at, c.name, 0.32, `font-weight="600" fill="${LINE}"`));
  return out.join("");
}

const body = (fl) => [
  poly(fl.plate, `fill="${PAPER}"`),
  fl.corridor ? poly(fl.corridor, `fill="#efede8"`) : "",
  ...fl.core.map(drawCore),
  poly(fl.plate, `fill="none" stroke="${INK}" stroke-width="0.12"`),
  ...fl.units.map(drawUnit),
].join("");

/** Title, north arrow and a 5 m scale bar in the bottom margin (the viewer's breadcrumb covers the top). */
function titleBlock(fl) {
  const { x, y, w, h } = fl.box, top = y + h - 1.4, right = x + w - 4;
  return [
    `<text x="${x + 1.5}" y="${top}" font-size="0.75" ${FONT} font-weight="700" fill="${INK}">${fl.title}</text>`,
    `<text x="${x + 1.5}" y="${top + 0.75}" font-size="0.4" ${FONT} fill="${LINE}">${fl.subtitle}</text>`,
    `<g transform="translate(${right},${top})"><circle r="0.7" fill="none" stroke="${INK}" stroke-width="0.05"/><path d="M0,-0.6 L0.28,0.4 L0,0.2 L-0.28,0.4 Z" fill="${INK}"/><text y="-0.85" font-size="0.4" text-anchor="middle" ${FONT} fill="${INK}">N</text></g>`,
    ...[0, 1, 2, 3, 4].map((k) => `<rect x="${right - 8 + k}" y="${top - 0.35}" width="1" height="0.25" fill="${k % 2 ? "#fff" : INK}" stroke="${INK}" stroke-width="0.03"/>`),
    `<text x="${right - 8}" y="${top + 0.4}" font-size="0.3" ${FONT} fill="${LINE}">0</text><text x="${right - 3.3}" y="${top + 0.4}" font-size="0.3" ${FONT} fill="${LINE}">5 m</text>`,
  ].join("");
}

const svg = (fl, box, width, focus) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.round((width * box.h) / box.w)}" viewBox="${f(box.x)} ${f(box.y)} ${f(box.w)} ${f(box.h)}"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" fill="#ffffff"/>${body(fl)}${focus ? fade(box, focus) : titleBlock(fl)}</svg>`;
/** Everything outside `outline` washed out. */
const fade = (b, outline) =>
  `<path fill-rule="evenodd" fill="#ffffff" fill-opacity="0.82" d="M${f(b.x)},${f(b.y)}h${f(b.w)}v${f(b.h)}h${f(-b.w)}Z M${outline.map(([x, y]) => `${f(x)},${f(y)}`).join(" L")}Z"/>`;

export const floorSvg = (floor, width) => svg(floor, floor.box, width);
/** One apartment, balconies included, with a margin. */
export function unitSvg(floor, unit, width) {
  const xs = unit.outline.map((p) => p[0]), ys = unit.outline.map((p) => p[1]), m = 1;
  const box = { x: Math.min(...xs) - m, y: Math.min(...ys) - m, w: Math.max(...xs) - Math.min(...xs) + 2 * m, h: Math.max(...ys) - Math.min(...ys) + 2 * m };
  return svg(floor, box, width, unit.outline);
}
