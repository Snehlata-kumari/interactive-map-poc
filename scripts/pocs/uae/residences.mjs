/**
 * Al Metlaa Residences (the UAE POC's `residences` scene) on the team's photo:
 *   node scripts/pocs/uae/residences.mjs [path/to/building.jpg]
 * Saves the photo as public/projects/uae/building-<hash>.webp (with the developer's
 * sign on the podium painted out), outlines every unit of the six stacks in
 * residences-units.mjs and patches data/pocs/uae/project.json: the scene's image
 * and hotspots, the floor value and the status / apartment-type colours.
 * Prices, statuses and views are samples (the POC's `about.demo`).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { units } from "./residences-units.mjs";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const SRC = process.argv[2] ?? path.join(os.homedir(), "Downloads/building.jpg");
const JSON_FILE = path.join(ROOT, "data/pocs/uae/project.json");
/** The part of the photo shown, in photo px [left, top, width, height]: the
 *  building centred and large, with the skyline around it for context. */
const CROP = [2400, 1550, 5400, 3375];
const OUT_W = 5400, OUT_H = Math.round((OUT_W * CROP[3]) / CROP[2]);

/** Signs to paint out, in photo px: [x, y, w, h, dx, dy] = the box and where to copy it
 *  from (the podium's sloping black panel, so the copy follows its slope). */
const SIGNS = [[4470, 5010, 115, 175, -110, -38]];

/** Colours for the façade photo (warm brick, grey render): status keeps the sales
 *  convention but avoids the brick's orange; types are an ordinal cool ramp, so
 *  the two never read as the same thing. Mid-saturation, slightly deep shades
 *  (not UI brights), so the fills read as tinted glass, not neon over the photo. */
const STATUS = { available: "#2E9E6E", booked: "#E2A93B", blocked: "#6B7785", sold: "#C2405A", unassigned: "#CBD2DB" };
const TYPE = { studio: "#5FB3C4", "1br": "#4F86C6", "2br": "#6E6BC4", "3br": "#9461B5" };

const KIND = {
  studio: { name: "Studio", area: 46, price: 550000, baths: 1, parking: 1 },
  "1br": { name: "1-bedroom apartment", area: 80, price: 930000, baths: 2, parking: 1 },
  "2br": { name: "2-bedroom apartment", area: 124, price: 1420000, baths: 3, parking: 2 },
  "3br": { name: "3-bedroom apartment", area: 172, price: 1930000, baths: 4, parking: 2 },
};
const VIEW = { a: "Town centre", b: "Town centre", c: "Community & park", d: "Community & park", e: "Boulevard", f: "Boulevard & lake" };

/** A stable 0–1 number per unit, so a rerun gives the same sample data. */
const rand = (id, salt) => crypto.createHash("sha1").update(id + salt).digest()[0] / 255;
const statusOf = (id, floor) => {
  const r = rand(id, "s") - floor * 0.012; // upper floors sell first
  return r < 0.16 ? "sold" : r < 0.3 ? "booked" : r < 0.34 ? "blocked" : "available";
};

// The photo, signs painted out.
let img = sharp(SRC);
const patches = await Promise.all(SIGNS.map(async ([x, y, w, h, dx, dy]) => ({
  input: await sharp(SRC).extract({ left: x + dx, top: y + dy, width: w, height: h }).toBuffer(), left: x, top: y,
})));
const [cl, ct, cw, ch] = CROP;
const webp = await sharp(await img.composite(patches).toBuffer()).extract({ left: cl, top: ct, width: cw, height: ch }).resize(OUT_W, OUT_H).webp({ quality: 82 }).toBuffer();
const file = `building-${crypto.createHash("sha1").update(webp).digest("hex").slice(0, 8)}.webp`;
for (const f of fs.readdirSync(path.join(ROOT, "public/projects/uae"))) if (/^building-[0-9a-f]{8}\.webp$/.test(f) && f !== file) fs.rmSync(path.join(ROOT, "public/projects/uae", f));
fs.writeFileSync(path.join(ROOT, "public/projects/uae", file), webp);

const pct = ([x, y]) => [Math.round(((x - cl) / cw) * 10000) / 100, Math.round(((y - ct) / ch) * 10000) / 100];
const hotspots = units()
  .sort((p, q) => q.floor - p.floor || p.si - q.si)
  .map(({ stack, si, floor, points }) => {
    const no = `${floor}${String(si + 1).padStart(2, "0")}`, id = `apt-${no}`, k = KIND[stack.type];
    const sellable = Math.round(k.area * (1 + (rand(id, "a") - 0.5) * 0.08));
    const price = Math.round((k.price * (1 + (floor - 1) * 0.02) * (sellable / k.area)) / 5000) * 5000;
    return {
      id, label: `Apartment ${no}`, points: points.map(pct), link: `plan-apartment-${stack.type}`,
      categories: { status: statusOf(id, floor), apartment: stack.type },
      values: { floor, sellable, price },
      info: {
        title: `Apartment ${no}`, subtitle: `${k.name} · Floor ${floor}`,
        rows: [{ label: "Bathrooms", value: String(k.baths) }, { label: "Parking", value: String(k.parking) }, { label: "View", value: VIEW[stack.id] }],
      },
    };
  });

const project = JSON.parse(fs.readFileSync(JSON_FILE, "utf8"));
for (const o of project.categories.status.options) if (STATUS[o.value]) o.color = STATUS[o.value];
for (const o of project.categories.apartment.options) if (TYPE[o.value]) o.color = TYPE[o.value];
project.values.floor ??= { label: "Floor" };
const scene = project.scenes.find((s) => s.id === "residences");
Object.assign(scene, {
  image: `/projects/uae/${file}`, size: [OUT_W, OUT_H], hotspots,
  // Lighter than the default, so the façade reads through the status colours.
  hotspotOpacity: { rest: 0.42, lit: 0.72, stroke: 1 },
  filters: { categories: ["status", "apartment"], ranges: ["floor", "sellable", "price"], search: true },
});
fs.writeFileSync(JSON_FILE, JSON.stringify(project, null, 1) + "\n");
console.log(`✔ residences: ${hotspots.length} units on ${file}`);
