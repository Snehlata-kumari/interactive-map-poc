/** Helpers shared by the POC seed specs (scripts/pocs/specs/*.mjs). */

/** Deterministic random numbers, so re-seeding gives the same demo data. */
export function rng(seed) {
  let a = [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const r2 = (v) => Math.round(v * 100) / 100;
export const pt = (x, y) => [r2(x), r2(y)];
export const pad = (n, w = 2) => String(n).padStart(w, "0");
export const between = (rand, lo, hi, step = 1) => r2(Math.round((lo + rand() * (hi - lo)) / step) * step);

/** Axis-aligned rectangle in image percent. */
export const rect = (x, y, w, h) => [pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)];

/** Parallelogram leaning by `dy` (isometric blocks on an aerial). */
export const slab = (x, y, w, h, dy = 0) => [pt(x, y + dy), pt(x + w, y), pt(x + w, y + h), pt(x, y + h + dy)];

/** Rotated ellipse as a polygon (curved buildings seen from above). */
export function ellipse(cx, cy, rx, ry, deg = 0, n = 18, aspect = 16 / 9) {
  const a = (deg * Math.PI) / 180;
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI;
    const x = rx * Math.cos(t), y = ry * Math.sin(t);
    // Rotate in pixel space, so the shape isn't skewed by the 16:9 percent box.
    return pt(cx + x * Math.cos(a) - y * Math.sin(a) * (1 / aspect), cy + (x * Math.sin(a) * aspect + y * Math.cos(a)));
  });
}

/** Pick a key by weight: { available: 70, sold: 30 }. */
export function weighted(rand, weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let x = rand() * total;
  for (const [k, w] of Object.entries(weights)) if ((x -= w) < 0) return k;
  return Object.keys(weights).at(-1);
}

export const STATUS = {
  label: "Status",
  options: [
    { value: "available", label: "Available", color: "#22c55e" },
    { value: "reserved", label: "Reserved", color: "#f59e0b" },
    { value: "sold", label: "Sold", color: "#ef4444" },
  ],
};

/** Floor bands on a building elevation, top floor first, each linking to its
 *  floor scene. `floors` = [{ n, scene }]; box = façade area in percent. */
export function floorBands(floors, { x = 18, y = 16, w = 64, h = 66 } = {}) {
  const fh = h / floors.length;
  return [...floors].sort((a, b) => b.n - a.n).map((f, i) => ({
    id: `floor-${f.n}`,
    label: f.n === 0 ? "Ground floor" : `Floor ${f.n}`,
    points: rect(x, y + i * fh + 0.3, w, fh - 0.6),
    link: f.scene,
  }));
}

/** Rooms of a unit plan laid out in two rows, widths in proportion to their
 *  size: `rooms` = [name, widthM, depthM]. Hotspots without data (they only
 *  name the room; a click zooms closer). */
export function roomHotspots(rooms) {
  const half = Math.ceil(rooms.length / 2);
  const rows = [rooms.slice(0, half), rooms.slice(half)];
  const out = [];
  rows.forEach((row, ri) => {
    const total = row.reduce((s, [, w]) => s + w, 0);
    let x = 8;
    for (const [name, w, d] of row) {
      const width = (84 * w) / total;
      out.push({
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        label: `${name} · ${w.toFixed(2)} × ${d.toFixed(2)} m`,
        points: rect(x + 0.3, 12 + ri * 38 + 0.3, width - 0.6, 38 - 0.6),
      });
      x += width;
    }
  });
  return out;
}
