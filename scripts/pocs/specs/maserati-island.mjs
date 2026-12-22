/**
 * Maserati Island (SAMANA Collecta), modelled on
 * https://www.samana-collecta.com/experience: Dubai map → island aerial
 * (Projects = building outlines, Amenities = zone pins with a view each) →
 * building inventory (the building turning in a drone orbit, drag to turn it,
 * units on the façade, coloured by type; filters: unit
 * number search, unit type, bedrooms, total floor area) → unit card
 * ("#321 · 1BR | 724 sq ft") with Balcony view, Unit plan, Explore unit.
 * From the reference: six buildings (Mistral, Ghibli, Bora, Levante,
 * Grecale, Shamal; G + 4 + roof), tree villas, water villas, sizes and
 * starting prices per type, PDC / non-PDC payment plans, 80+ amenities.
 * Unit numbers, statuses and exact prices are demo data.
 */
import { STATUS, between, ellipse, pad, pt, rng, weighted } from "../lib.mjs";
import { unitAt } from "../../../lib/orbit.mjs";
import { TOWER } from "../maserati-island/tower.mjs";
import { SLOTS_3, TOWER_3 } from "../maserati-island/tower-3.mjs";

const SLUG = "maserati-island";
const img = (p) => `/projects/${SLUG}/${p}`;
const rand = rng(SLUG);

const TYPES = [
  { value: "suite", label: "Suite", short: "Suite", color: "#e0b860", area: [414, 514], price: 1_500_000, beds: 0 },
  { value: "1br", label: "1 Bedroom", short: "1BR", color: "#9ccc65", area: [724, 730], price: 2_100_000, beds: 1 },
  { value: "2br", label: "2 Bedroom", short: "2BR", color: "#4db6ac", area: [1071, 1390], price: 3_800_000, beds: 2 },
  { value: "3br", label: "3 Bedroom", short: "3BR", color: "#5c8fd6", area: [1562, 2960], price: 6_500_000, beds: 3 },
  { value: "4br", label: "4 Bedroom", short: "4BR", color: "#9575cd", area: [4445, 4445], price: null, beds: 4 },
  { value: "villa", label: "Villa", short: "Villa", color: "#e57373", area: [2938, 2938], price: null, beds: null },
];
const typeOf = (v) => TYPES.find((t) => t.value === v);

const BUILDINGS = [
  { id: "mistral", title: "Mistral", code: "mis", shape: ellipse(36.4, 23, 9, 6.5, 14) },
  { id: "ghibli", title: "Ghibli", code: "ghi", shape: ellipse(32.6, 37, 9, 6.5, -10) },
  { id: "levante", title: "Levante", code: "lev", shape: ellipse(41, 50, 10, 6, -58) },
  { id: "bora", title: "Bora", code: "bor", shape: ellipse(55, 50, 10, 6, 58) },
  { id: "grecale", title: "Grecale", code: "gre", shape: ellipse(63.6, 37, 9, 6.5, 10) },
  { id: "shamal", title: "Shamal", code: "sha", shape: ellipse(59.8, 23, 9, 6.5, -14) },
];

/** Each building's 360° view: the team's drone orbit round a tower
 * (scripts/pocs/maserati-island/build.mjs) and the tower measured on it. */
const ORBIT = { video: img("videos/rotating-building.mp4"), frames: 599, tower: TOWER };
/** A second clip (the team's corporate-tower.mp4: a boxy office tower, half
 *  an orbit from street level), to compare with the first: Mistral's second
 *  view ("mistral-2"), its 16 floors above the lobby (1–16). */
const ORBIT_2 = { video: img("videos/corporate-tower.mp4"), frames: 240, tower: TOWER_3 };
/** Its films (the toggle at the top end): the team's drone fly-past and two night clips. */
const ORBIT_2_FILMS = [["drone", "Drone View", "corporate-tower-drone", "drone"], ["night", "Night View", "corporate-tower-night", "night"], ["night-2", "Night View 2", "corporate-tower-night-2", "night"]]
  .map(([id, label, file, icon]) => ({ id, label, video: img(`videos/${file}.mp4`), poster: img(`buildings/${file}.webp`), icon }));
/** Reference 2's units per floor, across its faces (west, sign face, east). */
const FACE_SLOTS = SLOTS_3;
const FACE_MIX = ["2br", "1br", "3br", "suite", "2br", "3br", "2br", "1br"];
/** Units per floor, round the tower (90° each), and their types by floor band. */
const ROUND = 4;
const MIX = [
  [36, ["4br", "4br", "4br", "4br"]],
  [28, ["3br", "2br", "3br", "2br"]],
  [12, ["2br", "1br", "2br", "suite"]],
  [1, ["1br", "suite", "1br", "suite"]],
];

/** A building's units on reference 1: ROUND per floor of the tower, numbered floor + 01–04. */
const towerUnits = (b) =>
  orbitUnits(b, TOWER, (floor) => {
    const mix = MIX.find(([from]) => floor >= from)[1];
    return mix.map((type, i) => ({ type, from: i * (360 / ROUND), to: (i + 1) * (360 / ROUND) }));
  });
/** Its units on reference 2: 16 floors (1–16), across the faces in view. */
const towerUnits2 = (b) =>
  orbitUnits(b, TOWER_3, () => FACE_SLOTS.map(([from, to], i) => ({ type: FACE_MIX[i], from, to })))
    .map((u) => ({ ...u, id: u.id.replace(`${b.code}-`, `${b.code}2-`) })); // other units than reference 1's, so other ids

/** Units on a filmed tower: per model floor, the slots `perFloor` gives; `base` is added to the floor number shown. */
function orbitUnits(b, tower, perFloor, base = 0) {
  const units = [];
  for (let floor = tower.floors; floor >= 1; floor--) {
    perFloor(floor).forEach(({ type, from, to }, i) => {
      const slot = { floor, from, to };
      const t = typeOf(type);
      const shown = floor + base;
      const num = `${shown}${pad(i + 1)}`;
      const area = between(rand, t.area[0], t.area[1]);
      const size = t.area[1] > t.area[0] ? (area - t.area[0]) / (t.area[1] - t.area[0]) : 0;
      const price = t.price && Math.round((t.price * (1 + shown * 0.012) * (1 + size * 0.6) * (0.98 + rand() * 0.04)) / 1000) * 1000;
      units.push({
        id: `${b.code}-${num}`,
        label: `Unit ${num}`,
        slot,
        points: unitAt(tower, slot, 0) ?? [],
        categories: { type, status: weighted(rand, { available: 62, reserved: 13, sold: 25 }) },
        values: { floor: shown, area, bedrooms: t.beds, ...(price && { price }) },
        info: {
          title: `#${num}`,
          subtitle: `${t.short} | ${area.toLocaleString("en")} sq ft · Floor ${shown}`,
          ...(!price && { rows: [{ label: "Price", value: "On request" }] }),
          media: unitMedia(type),
        },
      });
    });
  }
  return units;
}

const unitMedia = (type) => [
  { type: "image", label: "Balcony view", src: img(`units/balcony-${type}.webp`) },
  { type: "image", label: "Unit plan", src: img(`plans/${type}.webp`) },
  { type: "tour", label: "Explore unit", src: img(`tours/${type}.webp`) },
];

const villa = (id, label, points, extra = {}) => ({
  id, label, points,
  categories: { type: "villa", status: weighted(rand, { available: 70, reserved: 20, sold: 10 }) },
  values: { area: 2938 },
  info: { subtitle: "Villa | 2,938 sq ft", rows: [{ label: "Price", value: "On request" }], media: unitMedia("villa"), ...extra },
});

const zone = (id, label, category, x, y, description) => ({
  id, label, category, point: pt(x, y), icon: img(`amenities/${id}-thumb.webp`),
  info: { title: label, image: img(`amenities/${id}.webp`), description },
});


export default function build() {
  const filters = { categories: ["type", "status"], ranges: ["floor", "bedrooms", "area", "price"], search: true };
  // The UAE map first, as on Coral Bay and Lumen Ridge: the same satellite map and
  // landmark icons (copied from public/projects/uae/), Maserati Island pinned on
  // The World Islands off Dubai, opening the marina view.
  const landmark = (id, label, category, point, icon, rest) => ({ id, label, category, point, icon: img(`icons/${icon}.svg`), ...rest });
  const city = (title, description, rows, tag) => ({ info: { title, subtitle: "City", description, tag, rows: rows.map(([label, value]) => ({ label, value })) } });
  const scenes = [
    {
      id: "uae", title: "United Arab Emirates", image: img("location/uae.webp"), size: [1536, 1199], focus: [50, 50], markerFilter: false,
      markers: [
        landmark("maserati-island", "Maserati Island", "project", [51.2, 37.9], "residence", { link: "dubai" }),
        landmark("dubai-city", "Dubai", "city", [57.1, 34.7], "city", city("Dubai", "Maserati Island lies on The World Islands, about 4 km off the Jumeirah coast, reached by boat from Dubai.", [["Jumeirah coast", "4 km by boat"]], "Open")),
        landmark("abu-dhabi", "Abu Dhabi", "city", [31.19, 65.71], "city", city("Abu Dhabi", "The capital, about 140 km along the E11.", [["Drive", "1 h 30 min"]], "Capital")),
      ],
    },
    {
      id: "dubai", parent: "uae", title: "Dubai", image: img("location/marina.webp"), size: [3840, 2560],
      // As Lumen Ridge's marina Day View (blinking, names on callouts), in amber.
      hotspotStyle: "outline", hotspotColor: "#F59E0B", hotspotBlink: true, showLabels: true, labelStyle: "callout",
      // The team's photo over Dubai Marina towards the Palm (marina.jpg, 6000×4000,
      // saved at 3840×2560): two Emaar Beachfront towers are plotted (Lumen Ridge's city-2 paths: its Tower C
      // and Tower B), each opening one of the 360° drone views. Points in the 6000×4000 original.
      hotspots: [
        {
          id: "tower-360", label: "Mistral · Reference 1 (360°)", link: "mistral",
          points: [[3038.4, 2566.4], [3038.4, 2499.6], [3000.6, 2469.2], [3004.2, 2228.4], [3006, 2127.2], [3097.8, 2127.2], [3115.2, 2150], [3115.2, 2216.8], [3138, 2218.8], [3139.8, 2478.4], [3170.4, 2472.8], [3195, 2495.6], [3190.8, 2563.2]].map(([x, y]) => pt((x / 6000) * 100, (y / 4000) * 100)),
        },
        {
          id: "tower-360-2", label: "Mistral · Reference 2 (360°)", link: "mistral-2",
          points: [[2830.2, 2545.6], [2836.2, 2230.4], [2868.6, 2224.4], [2922, 2215.2], [2939.4, 2226.4], [2941.2, 2574], [2859, 2574]].map(([x, y]) => pt((x / 6000) * 100, (y / 4000) * 100)),
        },
      ],
    },
    {
      id: "island", parent: "dubai", title: "Maserati Island", image: img("masterplan/island.webp"), size: [2400, 1350],
      hotspotStyle: "outline", showLabels: true,
      hotspots: [
        ...BUILDINGS.map((b) => ({ id: b.id, label: b.title, points: b.shape, link: b.id })),
        villa("tree-villa-1", "Tree Villa 1", ellipse(45, 20.5, 2.6, 4.5, 0, 12), { title: "Tree Villa 1" }),
        villa("tree-villa-2", "Tree Villa 2", ellipse(51.6, 20.5, 2.6, 4.5, 0, 12), { title: "Tree Villa 2" }),
        { id: "water-villas", label: "Water Villas", points: ellipse(72, 30, 6, 3.5, 35, 14), link: "water-villas" },
      ],
      markers: [
        zone("welcome-centre", "Arrival & Welcome Centre", "arrival", 22, 30, "The arrival lobby and welcome lounge for residents and guests."),
        zone("yacht-berth", "Arrival & Yacht Berth", "arrival", 46, 70, "Private berths at the island's arrival jetty."),
        zone("beach-club", "Beach Club", "leisure", 33, 58, "La Spiaggia: beach club, loungers and pool bar."),
        zone("lagoon-pool", "Lagoon Pool", "leisure", 48, 54, "Central lagoon pool between Levante and Bora."),
        zone("kids-play", "Kids' Play Area", "leisure", 62, 58, "Shaded play area next to the beach."),
        zone("podcast-studio", "Podcast Studio", "leisure", 48, 32, "A soundproofed studio for residents."),
        zone("floating-restaurant", "Floating Restaurant", "dining", 48.4, 80, "Il Tavolo: dining on the water at the island's tip."),
      ],
    },
    // Each building in 360°: drag to circle it; its units are drawn on it in every frame.
    ...BUILDINGS.map((b) => ({
      id: b.id, parent: "island", title: b.title, image: img("buildings/tower.webp"), size: [1080, 1920], fit: "contain",
      orbit: ORBIT, hotspotStyle: "fill", colorBy: "type", filters, hotspots: towerUnits(b),
    })),
    // Mistral's second reference video (opened from its own tower on the first screen).
    {
      id: "mistral-2", parent: "island", title: "Mistral", image: img("buildings/corporate-tower.webp"), size: [1280, 720],
      orbit: ORBIT_2, hotspotStyle: "fill", colorBy: "type", filters, films: ORBIT_2_FILMS,
      hotspots: towerUnits2(BUILDINGS.find((b) => b.id === "mistral")),
    },
    {
      id: "water-villas", parent: "island", title: "Water Villas", image: img("buildings/water-villas.webp"), size: [2400, 1350],
      hotspotStyle: "fill", colorBy: "status", filters: { categories: ["status"], search: true },
      hotspots: Array.from({ length: 8 }, (_, i) => villa(`wv-${pad(i + 1)}`, `Water Villa ${i + 1}`, ellipse(14 + i * 10.3, 52 - Math.sin((i / 7) * Math.PI) * 14, 4, 6, 0, 12), { title: `Water Villa ${i + 1}` })),
    },
  ];

  return {
    name: "Maserati Island",
    rootScene: "uae",
    theme: { brand: "#0f4c5c" },
    about: {
      demo: true,
      developer: "SAMANA Collecta",
      location: "Spain Island, The World Islands, Dubai – about 4 km off the Jumeirah coast",
      tagline: "The first private Maserati Island in the world",
      description: "Six low-rise residence buildings, tree villas and water villas around a beach, a lagoon pool and a floating restaurant. Choose a building to see its units on the façade, filter by type, size and price, and open each unit's balcony view, plan and tour.",
      facts: [
        { label: "Buildings", value: "Mistral, Ghibli, Bora, Levante, Grecale, Shamal (G + 4 + roof)" },
        { label: "Unit types", value: "Suites, 1–4 bedroom residences, water villas" },
        { label: "Starting price", value: "AED 1.5M" },
        { label: "Amenities", value: "80+" },
        { label: "Handover", value: "To be confirmed" },
      ],
    },
    contact: { phone: "+971 0 000 0000", whatsapp: "+971 0 000 0000", email: "sales@example.com" },
    gallery: [
      { type: "image", label: "The island", src: img("gallery/hero.webp") },
      { type: "image", label: "Beach club", src: img("gallery/beach-club.webp") },
      { type: "image", label: "Residence living room", src: img("gallery/interior-living.webp") },
      { type: "image", label: "Terrace", src: img("gallery/terrace.webp") },
      { type: "video", label: "Island film", src: img("videos/island-film.mp4"), poster: img("gallery/hero.webp") },
      { type: "pdf", label: "Brochure", src: img("brochures/brochure.pdf") },
    ],
    markerCategories: {
      project: { label: "Maserati Island", color: "#0f4c5c", landmark: true, icon: img("icons/residence.svg") },
      city: { label: "City", color: "#0f172a", landmark: true, icon: img("icons/city.svg") },
      arrival: { label: "Arrival", color: "#0f4c5c" },
      leisure: { label: "Leisure", color: "#0891b2" },
      dining: { label: "Dining", color: "#c2410c" },
    },
    paymentPlans: [
      { name: "PDC", steps: [
        { label: "Down payment", value: "5%" },
        { label: "During construction", value: "15% (5% in months 6, 12 and 18)" },
        { label: "Monthly", value: "1% × 80 months (80%)" },
        { label: "Total", value: "100%" },
      ] },
      { name: "Non-PDC", steps: [
        { label: "Down payment", value: "10%" },
        { label: "During construction", value: "40% (5% in month 2, then 5% every 6 months × 7)" },
        { label: "After handover", value: "2% × 25 instalments (50%)" },
        { label: "Total", value: "100%" },
      ] },
    ],
    categories: {
      type: { label: "Unit type", options: TYPES.map(({ value, label, color }) => ({ value, label, color })) },
      status: STATUS,
    },
    values: {
      floor: { label: "Floor" },
      area: { label: "Total floor area", unit: "sq ft" },
      bedrooms: { label: "Number of bedrooms" },
      price: { label: "Price", prefix: "AED" },
    },
    scenes,
  };
}
