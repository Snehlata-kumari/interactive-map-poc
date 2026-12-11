/** The showcase POCs: one project.json each in data/pocs/<slug>/, images in
 *  public/projects/<slug>/. Same schema and viewer as the main project; only
 *  the data differs. Add a POC here and in lib/poc-projects.ts. */
export interface Poc {
  slug: string;
  name: string;
  developer: string;
  location: string;
  /** The live experience the POC is modelled on. */
  reference: string;
  summary: string;
  /** The levels a visitor walks through. */
  flow: string[];
  cover: string;
}

export const POCS: Poc[] = [
  {
    slug: "al-metlaa",
    name: "Al Metlaa",
    developer: "Bloom Holding",
    location: "Al Ain, Abu Dhabi",
    reference: "https://almetlaa.bloomholding.com/",
    summary: "The platform's first project, made in the SVG editor on the Al Metlaa model: map → region → city maps with plots coloured by status (filters for status, typology, plot area and GFA) → building → villa → floor plans.",
    flow: ["Map", "Region", "City", "Plots", "Villa", "Floor plan"],
    cover: "/projects/al-metlaa/city-4.webp",
  },
  {
    slug: "lumen-ridge",
    name: "Lumen Ridge",
    developer: "Fictional demo",
    location: "Abu Dhabi",
    reference: "https://ictred.ae/project",
    summary: "A made-up project on free stock photos, films and 360° rooms, working like ICTReD's experience: world map with Abu Dhabi → city map with places → district photo with the towers → two façade videos per tower (Change View) with every unit → floor plans with floor picker → unit card, Explore Plan and 360° VR.",
    flow: ["World", "City", "District", "Façade", "Floor", "Unit · VR"],
    cover: "/projects/lumen-ridge/location/city-aerial.webp",
  },
  {
    slug: "maserati-island",
    name: "Maserati Island",
    developer: "SAMANA Collecta",
    location: "The World Islands, Dubai",
    reference: "https://www.samana-collecta.com/experience",
    summary: "Island aerial with buildings and amenity zones → each building in a drone orbit (drag to turn it) with its units outlined on the façade as it turns → unit card with balcony view, unit plan and tour.",
    flow: ["Dubai", "Island", "Building 360°", "Unit"],
    cover: "/projects/maserati-island/location/palm-beach.webp",
  },
  {
    slug: "verdes-by-haven",
    name: "Verdes by Haven",
    developer: "Aldar",
    location: "Haven, Dubai",
    reference: "https://www.aldar.com/properties/en/uae/dubai/verdes-by-haven/a2DJ7000000Go9jMAC",
    summary: "Masterplan → building → floor → unit details page: photos, price card, amenities, virtual tour, floor plans, nearby places, payment plan.",
    flow: ["Dubai", "Masterplan", "Building", "Floor", "Unit details"],
    cover: "/projects/verdes-by-haven/gallery/hero.webp",
  },
];

export const getPoc = (slug: string) => POCS.find((p) => p.slug === slug);
