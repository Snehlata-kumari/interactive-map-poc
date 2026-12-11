/**
 * Verdes by Haven (Aldar), modelled on Aldar's property page for
 * Verdes-Mint-03-08: Dubai map → masterplan (buildings, amenities) →
 * building → floor plan (availability colours, price / area / bedroom
 * filters) → unit details page: photos, price card (Reserve now / Enquire
 * now), amenities, Virtual Tour / Floor Plans (lower + upper for duplexes) /
 * Nearby Places tabs, payment plan, similar units.
 * From the reference: building "Mint", unit Mint-03-08 = 2 Bedroom Duplex,
 * 2,898 sq ft, AED 3,412,790, Central Park View / Landscape, off-plan, direct
 * from developer, completion Q2 2028, and the amenity list. Other buildings
 * (names TBC), units, prices, distances and the payment plan are demo data.
 */
import { STATUS, between, floorBands, pad, pt, rect, rng, slab, weighted } from "../lib.mjs";

const SLUG = "verdes-by-haven";
const img = (p) => `/projects/${SLUG}/${p}`;
const rand = rng(SLUG);
const PER_SQFT = 1178; // ≈ AED 3,412,790 / 2,898 sq ft on the reference

const TYPES = [
  { value: "1br", label: "1 Bedroom Apartment", color: "#94a3b8", area: [820, 960], beds: 1, baths: 2 },
  { value: "2br", label: "2 Bedroom Apartment", color: "#64748b", area: [1280, 1480], beds: 2, baths: 3 },
  { value: "2br-duplex", label: "2 Bedroom Duplex", color: "#f59e0b", area: [2850, 2900], beds: 2, baths: 3, duplex: true },
  { value: "3br", label: "3 Bedroom Apartment", color: "#0ea5e9", area: [1780, 2050], beds: 3, baths: 4 },
  { value: "3br-duplex", label: "3 Bedroom Duplex", color: "#a855f7", area: [3300, 3600], beds: 3, baths: 4, duplex: true },
];
const VIEWS = [
  { value: "central-park", label: "Central Park View / Landscape" },
  { value: "pool", label: "Pool View" },
  { value: "community", label: "Community View" },
];
/** Eight units a floor: [type, view] left → right, top row then bottom row. */
const MIX = [["3br", "central-park"], ["2br", "central-park"], ["3br-duplex", "central-park"], ["2br", "central-park"], ["1br", "community"], ["2br", "pool"], ["1br", "pool"], ["2br-duplex", "central-park"]];
const AMENITIES = { "beach-club": "Beach club", "dog-park": "Dog park", gym: "Gym", "meeting-rooms": "Meeting rooms", mosque: "Mosque", cinema: "Private cinema", pool: "Swimming pool", garden: "Community garden", coworking: "Co-working spaces" };

const BUILDINGS = [
  { id: "mint", title: "Mint", floors: 10, shape: slab(40, 28, 16, 26, 6) },
  { id: "building-b", title: "Building B", floors: 8, shape: slab(60, 34, 15, 24, 5) },
];
const SOON = [
  { id: "building-c", title: "Building C", shape: slab(22, 36, 14, 22, 5) },
  { id: "building-d", title: "Building D", shape: slab(48, 58, 15, 18, 5) },
];

function unitsOf(b, floor) {
  return MIX.map(([type, view], i) => {
    const t = TYPES.find((x) => x.value === type);
    const code = `${pad(floor)}-${pad(i + 1)}`;
    const ref = b.id === "mint" && code === "03-08";
    const area = ref ? 2898 : between(rand, t.area[0], t.area[1]);
    const price = ref ? 3_412_790 : Math.round((area * PER_SQFT * (1 + floor * 0.01) * (0.97 + rand() * 0.06)) / 10) * 10;
    const name = `Verdes-${b.title.replace(/\s+/g, "")}-${code}`;
    const viewLabel = VIEWS.find((v) => v.value === view).label;
    return {
      id: `${b.id}-${code}`,
      label: `${b.title} ${code}`,
      points: rect(8 + (i % 4) * 21 + 0.3, (i < 4 ? 20 : 52) + 0.3, 21 - 0.6, 28 - 0.6),
      categories: { type, status: ref ? "available" : weighted(rand, { available: 55, reserved: 15, sold: 30 }), view },
      values: { price, area, bedrooms: t.beds, bathrooms: t.baths },
      info: {
        title: `${t.label.replace(" Apartment", "")} at Verdes by Haven`,
        subtitle: `Dubai | ${name}, ${viewLabel}`,
        image: img(`units/${type}-living.webp`),
        gallery: [img("gallery/hero.webp"), img("gallery/aerial.webp"), img("gallery/entrance.webp"), img(`units/${type}-living.webp`), img(`units/${type}-bedroom.webp`), img(`units/${type}-terrace.webp`)],
        amenities: Object.keys(AMENITIES),
        rows: [
          { label: "Property type", value: t.duplex ? "Duplex" : "Apartment" },
          { label: "Sales type", value: "Direct from developer" },
          { label: "Completion date", value: "Q2 2028" },
          { label: "Status", value: "Off-plan" },
        ],
        media: [
          { type: "tour", label: "Virtual tour", src: img(`tours/${type}.webp`) },
          ...(t.duplex
            ? [{ type: "image", label: "Lower floor", src: img(`plans/${type}-lower.webp`) }, { type: "image", label: "Upper floor", src: img(`plans/${type}-upper.webp`) }]
            : [{ type: "image", label: "Floor plan", src: img(`plans/${type}.webp`) }]),
        ],
        cta: { label: "Reserve now", href: `mailto:sales@example.com?subject=${encodeURIComponent(`Reserve ${name}`)}` },
      },
    };
  });
}

const amenity = (id, category, x, y) => ({ id, label: AMENITIES[id], category, point: pt(x, y) });
const place = (id, label, category, x, y) => ({ id, label, category, point: pt(x, y) });

export default function build() {
  const scenes = [
    {
      id: "dubai", title: "Dubai", image: img("location/dubai.webp"), size: [2400, 1350],
      markers: [
        { id: "verdes-by-haven", label: "Verdes by Haven", point: pt(56, 62), link: "masterplan" },
        place("downtown", "Downtown Dubai", "landmarks", 46, 26),
        place("dxb", "Dubai International Airport", "landmarks", 66, 12),
        place("global-village", "Global Village", "landmarks", 66, 48),
        place("outlet-mall", "Dubai Outlet Mall", "malls", 63, 68),
        place("city-centre", "City Centre", "malls", 40, 40),
        place("school-1", "School", "schools", 52, 55),
        place("school-2", "School", "schools", 60, 75),
        place("hospital-1", "Hospital", "health", 48, 66),
      ],
    },
    {
      id: "masterplan", parent: "dubai", title: "Verdes by Haven", image: img("masterplan/masterplan.webp"), size: [2400, 1350],
      hotspotStyle: "outline", showLabels: true,
      hotspots: [
        ...BUILDINGS.map((b) => ({ id: b.id, label: b.title, points: b.shape, link: b.id })),
        ...SOON.map((b) => ({ id: b.id, label: `${b.title} (launching soon)`, points: b.shape, info: { title: b.title, subtitle: "Launching soon", description: "Register your interest to hear first when this building is released." } })),
      ],
      markers: [
        amenity("beach-club", "leisure", 30, 70), amenity("pool", "leisure", 57, 50), amenity("cinema", "leisure", 70, 64),
        amenity("gym", "sport", 36, 30), amenity("dog-park", "sport", 82, 40),
        amenity("garden", "community", 44, 82), amenity("coworking", "community", 74, 26), amenity("meeting-rooms", "community", 80, 30), amenity("mosque", "community", 14, 22),
      ],
    },
  ];
  for (const b of BUILDINGS) {
    const floors = Array.from({ length: b.floors }, (_, i) => ({ n: i + 1, scene: `${b.id}-f${i + 1}` }));
    scenes.push({ id: b.id, parent: "masterplan", title: b.title, image: img(`buildings/${b.id}.webp`), size: [2400, 1350], hotspotStyle: "outline", hotspots: floorBands(floors, { x: 24, y: 12, w: 52, h: 74 }) });
    for (const f of floors)
      scenes.push({
        id: f.scene, parent: b.id, title: `Floor ${pad(f.n)}`, floor: f.n, image: img(`floors/${b.id}-typical.webp`), size: [2400, 1350],
        fit: "contain", hotspotStyle: "fill", colorBy: "status", showLabels: true,
        filters: { categories: ["type", "status", "view"], ranges: ["price", "area", "bedrooms"], search: true },
        hotspots: unitsOf(b, f.n),
      });
  }

  return {
    name: "Verdes by Haven",
    rootScene: "dubai",
    theme: { brand: "#e8641b" },
    about: {
      demo: true,
      developer: "Aldar",
      location: "Haven, Dubai",
      tagline: "Off-plan apartments and duplexes in Haven",
      description: "Apartments and duplexes overlooking Haven's central park. Pick a building and a floor to see what's available, then open a unit for photos, a virtual tour, floor plans and the price.",
      facts: [
        { label: "Status", value: "Off-plan" },
        { label: "Sales type", value: "Direct from developer" },
        { label: "Completion", value: "Q2 2028" },
        { label: "Unit types", value: "1–3 bedroom apartments and duplexes" },
      ],
    },
    contact: { phone: "+971 0 000 0000", email: "sales@example.com" },
    gallery: [
      { type: "image", label: "Verdes by Haven", src: img("gallery/hero.webp") },
      { type: "image", label: "Aerial", src: img("gallery/aerial.webp") },
      { type: "image", label: "Entrance", src: img("gallery/entrance.webp") },
      { type: "video", label: "Project film", src: img("videos/project-film.mp4"), poster: img("gallery/hero.webp") },
      { type: "pdf", label: "Brochure", src: img("brochures/brochure.pdf") },
    ],
    amenities: AMENITIES,
    nearby: [
      { label: "Global Village", distance: "15 min", category: "Leisure" },
      { label: "Dubai Outlet Mall", distance: "10 min", category: "Shopping" },
      { label: "Downtown Dubai", distance: "25 min", category: "City" },
      { label: "Dubai International Airport", distance: "30 min", category: "Travel" },
      { label: "Nearest school", distance: "5 min", category: "Education" },
      { label: "Nearest hospital", distance: "10 min", category: "Health" },
    ],
    paymentPlans: [
      { name: "Payment plan (illustrative)", steps: [
        { label: "On booking", value: "10%" },
        { label: "During construction", value: "50%" },
        { label: "On completion", value: "40%" },
      ] },
    ],
    markerCategories: {
      landmarks: { label: "Landmarks", color: "#334155" },
      malls: { label: "Malls", color: "#ea580c", compact: true },
      schools: { label: "Schools", color: "#4f46e5", compact: true },
      health: { label: "Health", color: "#dc2626", compact: true },
      leisure: { label: "Leisure", color: "#0891b2", compact: true },
      sport: { label: "Sport", color: "#7c3aed", compact: true },
      community: { label: "Community", color: "#16a34a", compact: true },
    },
    categories: {
      type: { label: "Unit type", options: TYPES.map(({ value, label, color }) => ({ value, label, color })) },
      status: STATUS,
      view: { label: "View", options: VIEWS },
    },
    values: {
      price: { label: "Price", prefix: "AED" },
      area: { label: "Built-up area", unit: "sq ft" },
      bedrooms: { label: "Bedrooms" },
      bathrooms: { label: "Bathrooms" },
    },
    scenes,
  };
}
