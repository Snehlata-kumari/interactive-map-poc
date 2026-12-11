import type { Plan, Room, RoomKind } from "./plans";

/** Interior image sources and credits. Replace sample images with the developer's own show-flat photos. */
export interface Credit { by: string; url: string; licence: string }
const haven = (id: string, by: string): Credit => ({ by, url: `https://polyhaven.com/a/${id}`, licence: "CC0" });

const CREDITS = {
  kiara: haven("kiara_interior", "Greg Zaal"),
  cayley: haven("cayley_interior", "Greg Zaal"),
  relax: haven("relax_inn_seaview_suite", "Dario Barresi & Jenelle van Heerden"),
  hotel: haven("hotel_room", "Greg Zaal"),
  bath: haven("modern_bathroom", "Adrian Kubasa"),
  ensuite: haven("en_suite", "Greg Zaal"),
  gemini: { by: "Google Gemini", url: "https://gemini.google.com/", licence: "AI-generated, user-provided image" },
  laundry: { by: "Kristen Wheatley", url: "https://commons.wikimedia.org/wiki/File:Washer_and_dryer_in_kitchen.jpg", licence: "CC BY 2.0" },
} satisfies Record<string, Credit>;

const ROOMS = "/dubai-marina/interior/rooms";

export const GEMINI_ROOM_IMAGES = {
  studio: `${ROOMS}/bedroom.webp`,
  living: undefined,
  kitchen: `${ROOMS}/kitchen.webp`,
  dining: undefined,
  balcony: `${ROOMS}/balcony.webp`,
  master: `${ROOMS}/bedroom.webp`,
  bedroom: `${ROOMS}/bedroom2.webp`,
  bathroom: `${ROOMS}/bathroom.webp`,
  ensuite: undefined,
  laundry: undefined,
  hall: `${ROOMS}/hall.webp`,
} satisfies Record<RoomKind, string | undefined>;

/** What each kind of room shows in "Explore plot" and which 360° scene it belongs to. */
export const ROOM_INFO: Record<RoomKind, { photo?: string; credit?: Credit; amenities: string[]; scene?: SceneId; fill: string }> = {
  studio: { photo: GEMINI_ROOM_IMAGES.studio, credit: CREDITS.gemini, amenities: ["Bed", "Split AC", "Smart TV", "Mini fridge & microwave", "Desk", "Sea view"], scene: "master", fill: "#eef3f1" },
  living: { photo: `${ROOMS}/living.jpg`, credit: CREDITS.kiara, amenities: ["Sofa", "Smart TV", "Sliding door to the balcony", "Open to the kitchen"], scene: "living", fill: "#f4efe6" },
  kitchen: { photo: GEMINI_ROOM_IMAGES.kitchen, credit: CREDITS.gemini, amenities: ["Fridge-freezer", "Hob & oven", "Fitted cabinets", "Breakfast bar"], scene: "living", fill: "#eaeef4" },
  dining: { photo: `${ROOMS}/dining.jpg`, credit: CREDITS.cayley, amenities: ["Dining table & chairs", "Ceiling fan", "Opens onto the balcony"], scene: "dining", fill: "#f4efe6" },
  balcony: { photo: GEMINI_ROOM_IMAGES.balcony, credit: CREDITS.gemini, amenities: ["Glass sliding doors", "Outdoor seating", "Marina & sea views"], scene: "dining", fill: "#e3f1f3" },
  master: { photo: GEMINI_ROOM_IMAGES.master, credit: CREDITS.gemini, amenities: ["King bed", "Split AC", "Smart TV", "Wardrobe", "Desk", "Sea view"], scene: "master", fill: "#eef3f1" },
  bedroom: { photo: GEMINI_ROOM_IMAGES.bedroom, credit: CREDITS.gemini, amenities: ["Double bed", "Ducted AC", "TV", "Wardrobe", "Armchair & desk"], scene: "bedroom", fill: "#eef3f1" },
  bathroom: { photo: GEMINI_ROOM_IMAGES.bathroom, credit: CREDITS.gemini, amenities: ["Bathtub", "Rain shower", "Basin & vanity", "Heated towel rail"], scene: "bathroom", fill: "#e6eef3" },
  ensuite: { photo: `${ROOMS}/ensuite.jpg`, credit: CREDITS.ensuite, amenities: ["Walk-in shower", "Basin", "WC"], scene: "ensuite", fill: "#e6eef3" },
  laundry: { photo: `${ROOMS}/laundry.jpg`, credit: CREDITS.laundry, amenities: ["Washing machine", "Tumble dryer", "Storage"], fill: "#eaeef4" },
  hall: { photo: GEMINI_ROOM_IMAGES.hall, credit: CREDITS.gemini, amenities: [], fill: "#f7f5f0" },
};

const TOUR_ORDER: RoomKind[] = ["hall", "studio", "living", "kitchen", "dining", "balcony", "master", "bedroom", "bathroom", "ensuite", "laundry"];

export interface GeminiRoomImage {
  id: string;
  name: string;
  src: string;
  rect: Room["rect"];
  amenities: string[];
  credit: Credit;
}

export function geminiRoomImagesForPlan(plan: Plan): GeminiRoomImage[] {
  const seen = new Set<string>();
  return [...plan.rooms]
    .sort((a, b) => TOUR_ORDER.indexOf(a.kind) - TOUR_ORDER.indexOf(b.kind))
    .flatMap((room) => {
      const src = GEMINI_ROOM_IMAGES[room.kind];
      const info = ROOM_INFO[room.kind];
      if (!src || !info.credit || seen.has(src)) return [];
      seen.add(src);
      return [{ id: room.id, name: room.name, src, rect: room.rect, amenities: info.amenities, credit: info.credit }];
    });
}

export type Amenity = "ac" | "tv" | "fridge" | "fan" | "washer" | "sofa" | "dining" | "bed" | "kitchen" | "bath" | "view" | "storage" | "desk";
export interface Pin { yaw: number; pitch: number; label: string; icon: Amenity; detail: string; photo?: string }
export interface Scene { name: string; pano: string; start: [yaw: number, pitch: number]; pins: Pin[]; credit: Credit }

const pin = (yaw: number, pitch: number, icon: Amenity, label: string, detail: string, photo?: string): Pin => ({ yaw, pitch, icon, label, detail, photo });

/** The 360° rooms of the house tour. Pins are yaw / pitch in degrees from the panorama centre. */
export const SCENES = {
  living: {
    name: "Living room & kitchen", pano: "living", start: [-62, -4], credit: CREDITS.kiara,
    pins: [
      pin(-81, 5, "tv", "Smart TV", "Wall-facing TV unit with storage drawers."),
      pin(42, -13, "sofa", "Sofa", "Three-seat sofa with throw and coffee table."),
      pin(118.5, 2, "fridge", "Fridge-freezer", "Full-height fridge-freezer in the kitchen."),
      pin(150, 0, "kitchen", "Kitchen", "Fitted kitchen with hob, oven and cabinets."),
      pin(134, -24, "washer", "Washing machine", "Washer and dryer in the utility cupboard next to the kitchen.", `${ROOMS}/laundry.jpg`),
      pin(-151, -12, "dining", "Breakfast bar", "Counter seating between the kitchen and the lounge."),
      pin(-30, 0, "view", "Balcony door", "Sliding glass door out to the balcony."),
    ],
  },
  dining: {
    name: "Dining & balcony", pano: "dining", start: [-123, -6], credit: CREDITS.cayley,
    pins: [
      pin(-123, -10, "dining", "Dining table", "Dining table and chairs by the glass doors."),
      pin(-150, 19, "fan", "Ceiling fan", "Ceiling fan with light over the dining area."),
      pin(7, 0, "view", "Balcony", "Glass doors open onto the balcony."),
      pin(-170, -2, "sofa", "Lounge", "The lounge seating behind the dining table."),
    ],
  },
  master: {
    name: "Master bedroom", pano: "master", start: [70, -6], credit: CREDITS.relax,
    pins: [
      pin(100, -24, "bed", "King bed", "King-size bed with side tables and reading lights."),
      pin(139, 14, "ac", "Air conditioning", "Wall-mounted split AC unit."),
      pin(2, 7.5, "tv", "TV", "Wall-mounted TV opposite the bed."),
      pin(7, -24, "fridge", "Mini fridge & microwave", "Mini fridge and microwave under the TV."),
      pin(45, 0, "view", "Sea view", "Sliding door to a private balcony with a sea view."),
      pin(-130, 0, "storage", "Wardrobe", "Built-in wardrobe by the entrance."),
      pin(-22.5, -14, "desk", "Desk", "Work desk and chair."),
    ],
  },
  bedroom: {
    name: "Second bedroom", pano: "bedroom", start: [90, -8], credit: CREDITS.hotel,
    pins: [
      pin(112, -24, "bed", "Double bed", "Double bed with side tables."),
      pin(-117, 39, "ac", "Ducted AC", "Ceiling air-conditioning vent."),
      pin(-64.5, 2, "tv", "TV", "TV on the dresser."),
      pin(-70, -30, "desk", "Dresser & desk", "Dresser with drawers that doubles as a desk."),
      pin(-10.5, -22, "sofa", "Armchair", "Reading armchair by the window."),
      pin(37.5, 18, "view", "Window", "Large window with curtains."),
      pin(90, 27, "storage", "Wardrobe", "Built-in wardrobe."),
    ],
  },
  bathroom: {
    name: "Family bathroom", pano: "bathroom", start: [-25, -10], credit: CREDITS.bath,
    pins: [
      pin(-15, -34, "bath", "Bathtub", "Free-standing bathtub."),
      pin(-135, 2, "bath", "Rain shower", "Walk-in rain shower with glass screen."),
      pin(-171, -24, "bath", "Basin & vanity", "Basin with vanity unit and mirror."),
      pin(75, -42, "bath", "WC", "Wall-hung WC."),
      pin(-66, 9, "bath", "Heated towel rail", "Heated towel rail."),
    ],
  },
  ensuite: {
    name: "En-suite", pano: "ensuite", start: [-40, -6], credit: CREDITS.ensuite,
    pins: [
      pin(-75, 0, "bath", "Shower", "Glass shower cubicle."),
      pin(157, -15, "bath", "Basin", "Basin with mirror."),
      pin(81, -25, "bath", "WC", "WC."),
      pin(21, 0, "fan", "To the bedroom", "The door to the bedroom, with its ceiling fan."),
    ],
  },
} satisfies Record<string, Scene>;
export type SceneId = keyof typeof SCENES;

/** Panorama size for this screen: 8k only where the GPU can hold it and the screen is large. */
export const panoSrc = (pano: string, big: boolean) => `/dubai-marina/interior/pano/${pano}-${big ? "8k" : "4k"}.jpg`;
