/**
 * Maserati Island (SAMANA Collecta), modelled on
 * https://www.samana-collecta.com/experience: Dubai map → island aerial
 * (Projects = building outlines, Amenities = zone pins with a view each) →
 * building inventory (units on the façade, coloured by type; filters: unit
 * number search, unit type, bedrooms, total floor area) → unit card
 * ("#321 · 1BR | 724 sq ft") with Balcony view, Unit plan, Explore unit.
 * From the reference: six buildings (Mistral, Ghibli, Bora, Levante,
 * Grecale, Shamal; G + 4 + roof), tree villas, water villas, sizes and
 * starting prices per type, PDC / non-PDC payment plans, 80+ amenities.
 * Unit numbers, statuses and exact prices are demo data.
 */
import { STATUS, between, ellipse, pad, pt, rng, weighted } from "../lib.mjs";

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

/** Unit types across one floor of a building, left → right (8 per floor). */
const FLOOR_MIX = ["3br", "2br", "1br", "suite", "suite", "1br", "2br", "3br"];

const BUILDINGS = [
  { id: "mistral", title: "Mistral", code: "mis", shape: ellipse(36.4, 23, 9, 6.5, 14) },
  { id: "ghibli", title: "Ghibli", code: "ghi", shape: ellipse(32.6, 37, 9, 6.5, -10) },
  { id: "levante", title: "Levante", code: "lev", shape: ellipse(41, 50, 10, 6, -58) },
  { id: "bora", title: "Bora", code: "bor", shape: ellipse(55, 50, 10, 6, 58) },
  { id: "grecale", title: "Grecale", code: "gre", shape: ellipse(63.6, 37, 9, 6.5, 10) },
  { id: "shamal", title: "Shamal", code: "sha", shape: ellipse(59.8, 23, 9, 6.5, -14) },
];

/** G + 4: five rows of eight units on the façade, slightly curved. */
function facadeUnits(b) {
  const units = [];
  for (let floor = 4; floor >= 0; floor--) {
    const row = 4 - floor;
    FLOOR_MIX.forEach((mix, i) => {
      // Top-floor corners are the 4-bedroom residences.
      const type = floor === 4 && (i === 0 || i === 7) ? "4br" : mix;
      const t = typeOf(type);
      const num = `${floor === 0 ? "G" : floor}${pad(i + 1)}`;
      const x = 12 + i * 9.5, y = 22 + row * 11.2 + Math.abs(i - 3.5) * 0.9;
      const area = between(rand, t.area[0], t.area[1]);
      const size = t.area[1] > t.area[0] ? (area - t.area[0]) / (t.area[1] - t.area[0]) : 0;
      const price = t.price && Math.round((t.price * (1 + floor * 0.025) * (1 + size * 0.6) * (0.98 + rand() * 0.04)) / 1000) * 1000;
      units.push({
        id: `${b.code}-${num}`,
        label: `Unit ${num}`,
        points: [pt(x + 0.3, y), pt(x + 9.2, y), pt(x + 9.2, y + 10.4), pt(x + 0.3, y + 10.4)],
        categories: { type, status: weighted(rand, { available: 62, reserved: 13, sold: 25 }) },
        values: { area, bedrooms: t.beds, ...(price && { price }) },
        info: {
          title: `#${num}`,
          subtitle: `${t.short} | ${area.toLocaleString("en")} sq ft`,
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

const landmark = (id, label, x, y) => ({ id, label, point: pt(x, y), category: "landmarks" });

export default function build() {
  const filters = { categories: ["type", "status"], ranges: ["bedrooms", "area", "price"], search: true };
  const scenes = [
    {
      id: "dubai", title: "Dubai", image: img("location/dubai.webp"), size: [2400, 1350],
      markers: [
        { id: "maserati-island", label: "Maserati Island", point: pt(30, 36), link: "island" },
        landmark("burj-al-arab", "Burj Al Arab", 42, 58),
        landmark("palm-jumeirah", "Palm Jumeirah", 30, 66),
        landmark("dubai-marina", "Dubai Marina", 20, 80),
        landmark("burj-khalifa", "Burj Khalifa", 66, 52),
        landmark("port-rashid", "Port Rashid", 66, 30),
        landmark("dxb", "Dubai International Airport", 84, 34),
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
    ...BUILDINGS.map((b) => ({
      id: b.id, parent: "island", title: b.title, image: img(`buildings/${b.id}.webp`), size: [2400, 1350],
      hotspotStyle: "fill", colorBy: "type", filters, hotspots: facadeUnits(b),
    })),
    {
      id: "water-villas", parent: "island", title: "Water Villas", image: img("buildings/water-villas.webp"), size: [2400, 1350],
      hotspotStyle: "fill", colorBy: "status", filters: { categories: ["status"], search: true },
      hotspots: Array.from({ length: 8 }, (_, i) => villa(`wv-${pad(i + 1)}`, `Water Villa ${i + 1}`, ellipse(14 + i * 10.3, 52 - Math.sin((i / 7) * Math.PI) * 14, 4, 6, 0, 12), { title: `Water Villa ${i + 1}` })),
    },
  ];

  return {
    name: "Maserati Island",
    rootScene: "dubai",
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
      landmarks: { label: "Landmarks", color: "#334155" },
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
      area: { label: "Total floor area", unit: "sq ft" },
      bedrooms: { label: "Number of bedrooms" },
      price: { label: "Price", prefix: "AED" },
    },
    scenes,
  };
}
