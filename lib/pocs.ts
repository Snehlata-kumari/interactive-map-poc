/** The showcase POCs: one project.json each in data/pocs/<slug>/, images in
 *  public/projects/<slug>/. Same schema and viewer as the main project; only
 *  the data differs. Add a POC here and in lib/poc-projects.ts. */
export interface Poc {
  slug: string;
  name: string;
  developer: string;
  location: string;
  /** The live experience the POC is modelled on (link on its card). */
  reference?: string;
  /** Built as its own pages under app/poc/<slug>/ (no project.json). */
  pages?: boolean;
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
    summary: "Bloom's villa community in Al Ain (2,268 plots, 12 clusters): UAE map → masterplan with districts and community amenities → Town Centre apartments, Lakeside (MT05) and Garden (MT07) clusters with plots by status and price → villa façade, details page (overview, plan, cutsheet, interior, gallery) and floor plans. Real plot data, sample prices.",
    flow: ["UAE", "Masterplan", "District", "Cluster", "Villa", "Details · Plan"],
    cover: "/projects/al-metlaa/villa/villa-photo.webp",
  },
  {
    slug: "coral-bay",
    name: "Coral Bay Residences",
    developer: "Fictional demo",
    location: "Jumeirah, Dubai",
    reference: "https://map-plot-dev.appskeeper.in/c3d9",
    summary: "Floors first: UAE map → Jumeirah location with landmarks → two island residences where every floor is a band on the façade, a click opens its floor plan with each residence by type and status → residence card (plan, photos, VR tour) and full details page.",
    flow: ["UAE", "Location", "Building", "Floor", "Residence", "Tour · Details"],
    cover: "/projects/coral-bay/buildings/coral-one.webp",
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
    cover: "/projects/maserati-island/location/marina.webp",
  },
  {
    slug: "verdes-by-haven",
    name: "Verdes by Haven",
    developer: "Aldar",
    location: "Dubai Marina, Dubai",
    pages: true,
    summary: "The Phase-1 property experience: satellite map of the UAE → Palm Jumeirah from above (wide view, drone tour) → Dubai Marina towers → a tower's floors → apartment floor plan, room gallery and 360° home tour.",
    flow: ["UAE", "Palm Jumeirah", "Dubai Marina", "Tower", "Floor", "Apartment · VR"],
    cover: "/palm-jumeirah/palm-jumeirah-view.jpg",
  },
];

export const getPoc = (slug: string) => POCS.find((p) => p.slug === slug);
