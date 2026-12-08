/**
 * Placeholder artwork (SVG → WebP via sharp) for assets the stakeholders
 * haven't sent yet. The kind follows the asset's folder, so it needs only the
 * project.json: location/ = map, masterplan/ = aerial, buildings/ =
 * elevation, floors/ = floor plan, plans/ = unit plan, tours/ = 360°
 * strip, anything else = photo card. Scene art draws the scene's hotspots, so
 * the clickable shapes sit on something that looks like the real thing.
 */

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const human = (file) => file.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function seeded(text) {
  let a = [...text].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381);
  return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const kindOf = (path) => {
  const folder = path.split("/").at(-2);
  if (/-thumb\.webp$/.test(path)) return "thumb";
  return { location: "map", masterplan: "aerial", buildings: "elevation", floors: "floorplan", plans: "plan", tours: "tour" }[folder] ?? "photo";
};

/** Default pixel size of an asset that isn't a scene image. */
export const sizeOf = (kind, path) =>
  kind === "tour" ? [2048, 1024] : kind === "thumb" ? [256, 256] : /hero/.test(path) ? [1920, 1080] : [1600, 1000];

const poly = (points, w, h) => points.map(([x, y]) => `${((x / 100) * w).toFixed(1)},${((y / 100) * h).toFixed(1)}`).join(" ");
function bbox(hotspots, w, h) {
  const xs = hotspots.flatMap((s) => s.points.map(([x]) => (x / 100) * w));
  const ys = hotspots.flatMap((s) => s.points.map(([, y]) => (y / 100) * h));
  return xs.length ? { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) } : { x0: w * 0.2, y0: h * 0.2, x1: w * 0.8, y1: h * 0.8 };
}

function watermark(path, w, h, dark) {
  const fs = Math.max(14, Math.round(w / 90));
  return `<text x="${fs}" y="${h - fs}" font-family="Arial, sans-serif" font-size="${fs}" fill="${dark ? "#fff" : "#000"}" fill-opacity="0.55">PLACEHOLDER · replace ${esc(path)} (${w}×${h})</text>`;
}

const ART = {
  map(_s, w, h, rand) {
    const coast = Array.from({ length: 41 }, (_, i) => {
      const x = (i / 40) * w;
      return `${x.toFixed(0)},${(h * (0.3 + 0.1 * Math.sin(i / 4 + rand() * 0.6) + 0.04 * Math.sin(i * 1.7))).toFixed(0)}`;
    });
    const roads = Array.from({ length: 14 }, () => {
      const y = h * (0.45 + rand() * 0.55), x = rand() * w;
      return `<path d="M${x} ${y} L${x + (rand() - 0.5) * w * 0.6} ${y + (rand() - 0.3) * h * 0.4}" stroke="#fff" stroke-opacity="0.7" stroke-width="${3 + rand() * 6}" fill="none"/>`;
    }).join("");
    const islands = Array.from({ length: 7 }, () => `<ellipse cx="${rand() * w}" cy="${h * (0.05 + rand() * 0.2)}" rx="${30 + rand() * 120}" ry="${12 + rand() * 40}" fill="#e3d9bf"/>`).join("");
    return `<rect width="${w}" height="${h}" fill="#8ec5d8"/>${islands}<polygon points="0,${h} ${coast.join(" ")} ${w},${h}" fill="#e6dcc3"/>${roads}`;
  },
  aerial(s, w, h, rand, night) {
    const b = bbox(s.hotspots ?? [], w, h), pad = w * 0.06;
    const land = night ? "#1f2b33" : "#e7dfc9", green = night ? "#22362c" : "#b7d19b";
    const trees = Array.from({ length: 90 }, () => `<circle cx="${b.x0 - pad + rand() * (b.x1 - b.x0 + 2 * pad)}" cy="${b.y0 - pad + rand() * (b.y1 - b.y0 + 2 * pad)}" r="${6 + rand() * 10}" fill="${night ? "#2c4a37" : "#7fae63"}"/>`).join("");
    const blocks = (s.hotspots ?? []).map((x) => {
      const p = poly(x.points, w, h);
      const lights = night ? Array.from({ length: 14 }, () => { const [px, py] = x.points[Math.floor(rand() * x.points.length)]; return `<circle cx="${(px / 100) * w + (rand() - 0.5) * 60}" cy="${(py / 100) * h + (rand() - 0.5) * 60}" r="3" fill="#ffd27a"/>`; }).join("") : "";
      return `<polygon points="${p}" fill="#000" fill-opacity="0.18" transform="translate(14 18)"/><polygon points="${p}" fill="${night ? "#33424e" : "#f6f4ef"}" stroke="${night ? "#55697a" : "#b9b2a5"}" stroke-width="4"/>${lights}`;
    }).join("");
    return `<defs><linearGradient id="sea" x2="0" y2="1"><stop offset="0" stop-color="${night ? "#0a1d2b" : "#86cfdc"}"/><stop offset="1" stop-color="${night ? "#06121c" : "#3f9fb4"}"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#sea)"/>
      <rect x="${b.x0 - pad}" y="${b.y0 - pad}" width="${b.x1 - b.x0 + 2 * pad}" height="${b.y1 - b.y0 + 2 * pad}" rx="${pad}" fill="${land}"/>
      <ellipse cx="${(b.x0 + b.x1) / 2}" cy="${(b.y0 + b.y1) / 2}" rx="${(b.x1 - b.x0) / 3}" ry="${(b.y1 - b.y0) / 4}" fill="${green}"/>${trees}${blocks}`;
  },
  elevation(s, w, h) {
    const b = bbox(s.hotspots ?? [], w, h);
    const glass = (s.hotspots ?? []).map((x, i) => {
      const p = poly(x.points, w, h);
      return `<clipPath id="c${i}"><polygon points="${p}"/></clipPath><polygon points="${p}" fill="#9fbccd"/><rect x="0" y="0" width="${w}" height="${h}" fill="url(#mullion)" clip-path="url(#c${i})"/><polygon points="${p}" fill="none" stroke="#f4f2ec" stroke-width="10"/>`;
    }).join("");
    return `<defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#bcdcf0"/><stop offset="1" stop-color="#f2f6f8"/></linearGradient>
      <pattern id="mullion" width="70" height="${h}" patternUnits="userSpaceOnUse"><rect width="5" height="${h}" fill="#e8e6e0"/></pattern></defs>
      <rect width="${w}" height="${h}" fill="url(#sky)"/>
      <rect x="${b.x0 - 30}" y="${b.y0 - 40}" width="${b.x1 - b.x0 + 60}" height="${b.y1 - b.y0 + 60}" fill="#ecebe6"/>
      <rect x="${b.x0 - 60}" y="${b.y0 - 60}" width="${b.x1 - b.x0 + 120}" height="24" fill="#d9d6ce"/>${glass}
      <rect y="${b.y1 + 20}" width="${w}" height="${h - b.y1}" fill="#cfc8b8"/>
      ${Array.from({ length: 12 }, (_, i) => `<circle cx="${(i + 0.5) * (w / 12)}" cy="${b.y1 + 30}" r="${38 + (i % 3) * 10}" fill="#6f9c5a"/>`).join("")}`;
  },
  floorplan(s, w, h) {
    const b = bbox(s.hotspots ?? [], w, h);
    const units = (s.hotspots ?? []).map((x) => `<polygon points="${poly(x.points, w, h)}" fill="#fbfaf7" stroke="#3f3f46" stroke-width="5"/>`).join("");
    return `<rect width="${w}" height="${h}" fill="#f1f0ec"/>
      <rect x="${b.x0 - 24}" y="${b.y0 - 24}" width="${b.x1 - b.x0 + 48}" height="${b.y1 - b.y0 + 48}" fill="#e4e2dc" stroke="#27272a" stroke-width="12"/>${units}`;
  },
  plan(s, w, h) {
    const tone = (label) => (/bed|majlis/i.test(label) ? "#f3eee6" : /bath|powder/i.test(label) ? "#e5eef2" : /balcony|terrace/i.test(label) ? "#e3eddf" : /kitchen/i.test(label) ? "#eeede8" : "#f8f6f1");
    const b = bbox(s.hotspots ?? [], w, h);
    const rooms = (s.hotspots ?? []).map((x) => `<polygon points="${poly(x.points, w, h)}" fill="${tone(x.label ?? "")}" stroke="#27272a" stroke-width="7"/>`).join("");
    return `<rect width="${w}" height="${h}" fill="#ffffff"/><rect x="${b.x0 - 14}" y="${b.y0 - 14}" width="${b.x1 - b.x0 + 28}" height="${b.y1 - b.y0 + 28}" fill="none" stroke="#18181b" stroke-width="16"/>${rooms}`;
  },
  tour(_s, w, h, _r, _n, title) {
    const panels = Array.from({ length: 8 }, (_, i) => `<rect x="${(i * w) / 8}" y="${h * 0.22}" width="${w / 8}" height="${h * 0.46}" fill="${i % 2 ? "#e9e3d8" : "#f3eee5"}"/><rect x="${(i * w) / 8 + w / 32}" y="${h * 0.3}" width="${w / 16}" height="${h * 0.26}" fill="#a9c7d8" opacity="${i % 3 ? 1 : 0}"/>`).join("");
    const labels = [0.125, 0.375, 0.625, 0.875].map((f) => `<text x="${w * f}" y="${h * 0.8}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${h / 34}" fill="#52525b">360° · ${esc(title)}</text>`).join("");
    return `<rect width="${w}" height="${h * 0.22}" fill="#f5f5f4"/>${panels}<rect y="${h * 0.68}" width="${w}" height="${h * 0.32}" fill="#cbbfa9"/>${labels}`;
  },
  thumb(_s, w, h, _r, _n, title, brand) {
    const initials = title.split(" ").filter((t) => t !== "Thumb").slice(0, 2).map((t) => t[0]).join("");
    return `<rect width="${w}" height="${h}" fill="${brand}"/><text x="${w / 2}" y="${h / 2 + w / 10}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${w / 3.2}" fill="#fff">${esc(initials)}</text>`;
  },
  photo(_s, w, h, rand, _n, title, brand) {
    const shapes = Array.from({ length: 6 }, () => `<circle cx="${rand() * w}" cy="${rand() * h}" r="${h * (0.15 + rand() * 0.35)}" fill="#fff" fill-opacity="${0.04 + rand() * 0.06}"/>`).join("");
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${brand}"/><stop offset="1" stop-color="#111827"/></linearGradient></defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/>${shapes}
      <text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${h / 12}" fill="#fff">${esc(title)}</text>
      <text x="${w / 2}" y="${h / 2 + h / 12}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${h / 30}" fill="#fff" fill-opacity="0.75">Photo placeholder – to be supplied</text>`;
  },
};

/** SVG markup for one asset. `scene` is set when the asset is a scene image. */
export function placeholderSvg({ path, size, scene, brand = "#334155" }) {
  const kind = kindOf(path);
  const [w, h] = size;
  const rand = seeded(path);
  const night = /night/.test(path);
  const title = human(path.split("/").at(-1));
  const body = ART[kind](scene ?? {}, w, h, rand, night, title, brand);
  const dark = night || kind === "photo" || kind === "thumb";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${kind === "thumb" ? "" : watermark(path, w, h, dark)}</svg>`;
}
