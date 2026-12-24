/**
 * The data schema: one project = a tree of scenes (data/project.json).
 * Every point is [x, y] in PERCENT (0–100) of the scene image, never pixels,
 * so overlays line up at any screen size. Geometry lives only in
 * project.json; an API may override text/images/icons/data (ContentPatch).
 */

export type Point = [number, number];

export interface Project {
  name: string;
  /** Scene shown at `/`. */
  rootScene: string;
  /** Overrides the design-system brand colour (`--color-brand`). */
  theme?: { brand?: string };
  /** Which on-screen parts show, and where. Without it: the standard layout
   *  (defaults, presets and precedence in contract/ui.ts). */
  ui?: Ui;
  /** Filterable dimensions (status, type…); hotspots pick one value each. */
  categories?: Record<string, Category>;
  /** Numeric fields (area, price…): card rows and range filters. */
  values?: Record<string, ValueField>;
  /** Project facts for the "About" panel (developer, handover, description…). */
  about?: About;
  /** Sales contact: the toolbar's call / WhatsApp / email links and the card CTAs. */
  contact?: { phone?: string; whatsapp?: string; email?: string };
  /** Project media (renders, videos, brochure), opened from the toolbar. */
  gallery?: Media[];
  /** Marker groups (landmarks, schools, pools…): a show/hide bar on scenes
   *  whose markers use them. */
  markerCategories?: Record<string, MarkerCategory>;
  /** How routes between places show. */
  routes?: RouteSettings;
  /** Amenities by id; a unit lists the ones it has in `info.amenities`. */
  amenities?: Record<string, string>;
  /** Nearby places (with travel time) shown in a unit's details. */
  nearby?: { label: string; distance?: string; category?: string }[];
  paymentPlans?: PaymentPlan[];
  scenes: Scene[];
}

type Shown = { visible?: boolean };
type Corner = "bottom-left" | "bottom-right";
type LegendPlace = "bottom" | Corner;

export interface Ui {
  /** Sets several components at once; `components` overrides it. */
  preset?: "sidebar-left" | "sidebar-right" | "map-only";
  components?: {
    /** `collapsed`: starts closed, with a Filters button to open it. `width`: 240–480 px. */
    filter?: Shown & { position?: "left" | "right"; collapsed?: boolean; width?: number };
    /** The search box inside the filter panel. */
    search?: Shown;
    /** The units as a list, a second tab of the filter panel (off by default). */
    unitList?: Shown;
    legend?: Shown & { position?: LegendPlace };
    markerBar?: Shown;
    floorPicker?: Shown & { position?: Corner };
    zoomControls?: Shown & { position?: Corner };
    /** About, gallery and full screen. */
    projectTools?: Shown & { position?: Corner };
    /** The trail only: the Back button always stays. */
    breadcrumb?: Shown;
    /** The card of a clicked unit or marker: a floating "panel" or a full-height "drawer". */
    detailPanel?: Shown & { position?: "left" | "right"; mode?: "panel" | "drawer"; width?: number };
  };
  /** Overrides below 768 px, where the filter and the card are bottom sheets. */
  mobile?: {
    filter?: Shown & { collapsed?: boolean };
    search?: Shown;
    unitList?: Shown;
    legend?: Shown & { position?: LegendPlace };
    markerBar?: Shown;
    floorPicker?: Shown & { position?: Corner };
    zoomControls?: Shown & { position?: Corner };
    projectTools?: Shown & { position?: Corner };
    breadcrumb?: Shown;
    detailPanel?: Shown;
  };
}

export interface About {
  developer?: string;
  location?: string;
  tagline?: string;
  description?: string;
  /** Free-form facts: Handover, Units, Starting price… */
  facts?: { label: string; value: string }[];
  /** Brochure PDF URL. */
  brochure?: string;
  website?: string;
  /** Placeholder images and fictional inventory (a marker for maintainers; not shown). */
  demo?: boolean;
}

export interface MarkerCategory {
  label: string;
  color?: string;
  /** Small round pins without a label (the label shows on hover). */
  compact?: boolean;
  /** Map-style landmarks (Bloom's maps): the white outline icon itself on the
   *  map with the name in capitals under it, no pin. Needs an `icon`. */
  landmark?: boolean;
  /** Icon (SVG / image URL, or `builtin:<name>`: contract/icons.ts) for this group's markers; a marker's own `icon` wins. */
  icon?: string;
  /** How its pins look; wins over `compact` / `landmark`: a name on a pill,
   *  the icon on a coloured disc or a see-through one, or a small dot. */
  style?: "label" | "badge" | "glyph" | "dot";
  /** The icon disc's size, screen pixels. */
  size?: number;
  /** Its pins ripple. Unset: labels and dots do, badges and glyphs only where the pin opens a scene. */
  pulse?: boolean;
}

/** The way from one place on a scene to another, shown when `to` is picked. */
export interface Route {
  id: string;
  /** Marker or hotspot ids of the scene. */
  from: string;
  to: string;
  /** Points it passes in between; none = a plain arc. */
  via?: Point[];
  mode?: "drive" | "walk" | "cycle" | "transit";
  /** Kilometres. */
  distance?: number;
  minutes?: number;
  /** Instead of the project's route colour. */
  color?: string;
}

/** How routes look and what they say (defaults: contract/routes.ts). */
export interface RouteSettings {
  visible?: boolean;
  showDistance?: boolean;
  showTime?: boolean;
  unit?: "km" | "mi";
  color?: string;
  /** Screen pixels. */
  width?: number;
  dashed?: boolean;
  animate?: boolean;
}

export interface PaymentPlan {
  name: string;
  steps: { label: string; value: string }[];
}

/** A photo, video, 360° tour (equirectangular image or tour URL) or PDF. */
export interface Media {
  /** `model`: a 3D model (.glb / .gltf), turned and zoomed in the viewer. */
  type: "image" | "video" | "tour" | "pdf" | "model";
  src: string;
  /** Button / tab label ("Balcony view", "Floor plan", "Enter VR"). */
  label?: string;
  /** Video poster image. */
  poster?: string;
  /** Of several items sharing a button ("Enter VR · Kitchen", "Enter VR · Living"…), the one it opens on. */
  start?: boolean;
  /** Tour: the direction it opens facing, in degrees from the image's centre (−180…180, right is +). */
  yaw?: number;
  /** Tour: doorways to other tours of the same list (`to` = their `label`), drawn as rings to click (walk through). */
  links?: TourLink[];
}

export interface TourLink {
  to: string;
  /** Degrees from the image's centre, right is + (as `yaw`). */
  yaw: number;
  /** Degrees above the horizon; default −20 (the floor in the doorway). */
  pitch?: number;
}

export interface Category {
  label: string;
  options: { value: string; label: string; color?: string }[];
}

export interface ValueField {
  label: string;
  unit?: string;
  /** Written before the number, e.g. "AED" → "AED 3,412,790". */
  prefix?: string;
}

export interface Scene {
  /** Unique; also its URL segment (`/masterplan/phase-1`). */
  id: string;
  /** The scene this one is opened from (breadcrumb, Back). Omit for the root. */
  parent?: string;
  title: string;
  image: string;
  /** "cover" (default) fills the screen, cropping; "contain" shows it all
   *  (plot grids, floor plans). */
  fit?: "cover" | "contain";
  /** Source image size in px; lets the map lay out before the image loads. */
  size?: [number, number];
  /** "fill" coloured plots, "outline" zones, "hidden" until hovered,
   *  "invisible" never drawn and no hover label (still clickable and
   *  focusable: a photo you click into, e.g. a villa). */
  hotspotStyle?: "fill" | "outline" | "hidden" | "invisible";
  /** Image point (percent) the scene opens centred on, e.g. a tall tower's
   *  upper floors when "cover" crops the top. Default: the centre. */
  focus?: Point;
  /** Show the image (and video) mirrored left-right, e.g. one building's
   *  clip standing in for another's back. Hotspots are given as shown. */
  flip?: boolean;
  /** Colour of "outline" zones: a soft wash of it over each shape with a
   *  faint edge, deeper on hover (ICTReD's towers, "#DB324D"). Without it
   *  outlines are white. */
  hotspotColor?: string;
  /** Each zone gets a blinking marker in hotspotColor at its centre, its
   *  name above it, and the zone's shape shows only while the marker or the
   *  area is hovered or focused,
   *  unless hotspotOpacity is set: then zones are always washed in
   *  hotspotColor (`rest`), deeper when lit. For areas that open something
   *  (a city on a world map, plot areas on an aerial). */
  hotspotRings?: boolean;
  /** "fill" shapes' fill opacity at rest and when hovered / selected (0–1,
   *  default 0.45 / 0.7): lighter keeps a render visible under floor bands.
   *  Also tinted "outline" zones' wash (default 0.3 / 0.55, or hidden at rest
   *  with hotspotRings). `stroke`: the resting edge's opacity (default 0.9
   *  for "fill", 0.45 for zones). */
  hotspotOpacity?: { rest: number; lit: number; stroke?: number };
  /** The shapes gently blink (fade in and out together) to draw the eye,
   *  held steady while hovered or selected; off under reduced motion. */
  hotspotBlink?: boolean;
  /** This scene's own category colours (category → option value → colour),
   *  e.g. status colours that stand out on its photo; shapes, legend, filters
   *  and cards use them. Others keep the project's. */
  palette?: Record<string, Record<string, string>>;
  /** A villa's details (Al Metlaa style): a bar at the bottom of the scene
   *  ("MT07-V6-102 · Villa 6BR", View details) opens a full page with a side
   *  menu: Overview, Floor plan, Cutsheet, Interior, Gallery. */
  details?: VillaDetails;
  /** Films of the same place (a drone fly-past, the tower at night): a
   *  toggle at the top end plays one over the scene, looping, with the
   *  player's controls; "Interactive" goes back to the scene and its units. */
  films?: SceneFilm[];
  /** Looping background video (a building façade); `image` is its poster
   *  and fallback, `size` the video's size. Hotspots are drawn over it. */
  video?: string;
  /** Looping ambient sound (MP3) for the scene. A Sound button turns it on;
   *  it starts off (browsers only allow sound after a click) and the choice
   *  carries over to the next scene. */
  audio?: string;
  /** Sibling scenes showing the same place from other sides ("Change View"):
   *  list every one, this scene included, on each of them. */
  angles?: { label: string; scene: string }[];
  /** A video of the camera circling the building (frame 0 = the scene's
   *  image): dragging sideways scrubs it, so the building turns. Hotspots with
   *  a `slot` are drawn on the building in every frame (lib/orbit.mjs). */
  orbit?: Orbit;
  /** Label of a card button that zooms onto the selected shape
   *  ("Explore Plan" on a furnished floor plan). */
  explore?: string;
  /** Alternative images of the same view (Day / Night): same geometry, so
   *  the hotspots fit every one. The first is shown by default. */
  views?: { id: string; label: string; image: string }[];
  /** Floor number: scenes with one that open from the same scene get a floor
   *  picker (on the building and on each floor). */
  floor?: number;
  /** Always show the hotspots' labels on the map (buildings on a masterplan). */
  showLabels?: boolean;
  /** How showLabels draws them: "tag" (default) a tag on each shape;
   *  "callout" a card up above each shape on a thin line down to its top,
   *  with what it opens ("120 units · 64 available"), so close towers on a
   *  skyline photo stay clear. Clicking a callout opens its shape. */
  labelStyle?: "tag" | "callout";
  /** `false`: no show/hide bar for the marker categories at the bottom
   *  (shown by default when the markers span two or more categories). */
  markerFilter?: boolean;
  /** Category id the hotspots are coloured by (and shown as a legend). */
  colorBy?: string;
  filters?: { categories?: string[]; ranges?: string[]; search?: boolean };
  hotspots?: Hotspot[];
  markers?: Marker[];
  /** Routes between its places; picking a place draws the one to it. */
  routes?: Route[];
}

export interface Hotspot {
  /** Unique in its scene; API content matches on it, and live units without a `unitRef`. */
  id: string;
  /** Image percentages. With a `slot`: the outline on the scene's image
   *  (frame 0), empty when that unit faces away there. */
  points: Point[];
  /** Orbit scenes: the unit's place on the building, drawn on every frame. */
  slot?: OrbitSlot;
  /** Accessible name and tooltip. Default: the id. */
  label?: string;
  /** Scene id to zoom into. Without `info`, a click goes there even when the
   *  hotspot has data (façade units → their floor). */
  link?: string;
  /** Any other URL (http opens in a new tab). */
  href?: string;
  /** Overrides the scene's `hotspotStyle` for this shape, e.g. an "outline"
   *  region around coloured "fill" districts. */
  style?: "fill" | "outline" | "hidden" | "invisible";
  /** Its own colour (#rrggbb), instead of its category's. */
  color?: string;
  /** Its name on the map, instead of the scene's `showLabels` / `labelStyle`. */
  labelStyle?: "none" | "tag" | "callout";
  categories?: Record<string, string>;
  values?: Record<string, number>;
  /** The client's own reference of this unit ("MT-P7-020"), which live units
   *  match on (contract: `dataSource`). */
  unitRef?: string;
  /** A details card opened on click (its button then follows link/href). */
  info?: Info;
}

export interface Marker {
  id: string;
  point: Point;
  label: string;
  /** Image URL shown in the pin. */
  icon?: string;
  /** Id in `markerCategories` (colour, show/hide bar). */
  category?: string;
  /** Its own colour (#rrggbb), instead of its category's. */
  color?: string;
  /** How this pin looks, instead of its category's `style`. */
  style?: MarkerCategory["style"];
  link?: string;
  info?: Info;
  /** A destination's rich callout (with `link`): a card with this photo, the
   *  label, `subtitle` and an action (`cta`, default "Explore"), on a leader
   *  line down to a rippling dot on the point. */
  callout?: { image: string; subtitle?: string; cta?: string };
}

export interface VillaDetails {
  /** "unit" for an apartment (labels say unit / floor plan, not plot / villa). */
  kind?: "villa" | "unit";
  /** The client's own reference of this unit: live status, price… replace the saved ones. */
  unitRef?: string;
  /** Plot / unit number, e.g. "MT07-V6-102". */
  title: string;
  /** Typology and façade, shown under the title ("Villa 6BR", "Type 3"). */
  subtitle?: string[];
  /** A `status` option value of the project's categories (badge colour). */
  status?: string;
  /** Overview photo (and the Overview card's thumbnail). */
  image: string;
  /** Headline numbers: bedrooms, plot area, GFA, parking, price. */
  stats?: { label: string; value: number; unit?: string }[];
  specs?: { label: string; value: string }[];
  location?: { label: string; value: string }[];
  /** Floor plan image (both floors), and the scene with the clickable plan. */
  plan?: string;
  planScene?: string;
  /** Plot cutsheet PDF. */
  cutsheet?: string;
  /** 360° rooms ("tour" media, with their doorway `links`): the Explore VR view. */
  tour?: Media[];
  /** The unit on its whole floor (Floor plan → On the Floor): the floor plan
   *  and the unit's outline on it (image percent). */
  onFloor?: { image: string; size: [number, number]; outline: Point[] };
  interior?: string[];
  gallery?: string[];
  /** Sample content (a marker for maintainers; not shown). */
  demo?: boolean;
}

export interface Info {
  title?: string;
  subtitle?: string;
  /** Short status beside the title ("Open", "Planned", "Ready to move in"). */
  tag?: string;
  /** A unit's full page (the same as a scene's `details`: overview, floor
   *  plan, cutsheet, Explore VR, interior, gallery), opened from the card's
   *  View details instead of the property page. */
  details?: VillaDetails;
  image?: string;
  description?: string;
  rows?: { label: string; value: string }[];
  cta?: { label: string; href: string };
  /** Buttons that open media: "Enter VR", "Unit plan", "Balcony view". */
  media?: Media[];
  /** Photos; with these (or amenities) the card offers a full details page. */
  gallery?: string[];
  /** Ids in the project's `amenities`. */
  amenities?: string[];
}

/** What the content API may change — never geometry. Keys are scene ids,
 *  and `sceneId/hotspotId` / `sceneId/markerId`. */
export interface ContentPatch {
  project?: { name?: string };
  scenes?: Record<string, { title?: string; image?: string }>;
  hotspots?: Record<string, Partial<Pick<Hotspot, "label" | "categories" | "values" | "info" | "href">>>;
  markers?: Record<string, Partial<Pick<Marker, "label" | "icon" | "info">>>;
}

/** Live unit data (status, price…), matched to a hotspot by its `unitRef`, else its id. */
export interface Unit {
  id: string;
  scene?: string;
  categories?: Record<string, string>;
  values?: Record<string, number>;
  /** Categories / values to leave out, saved ones included (no price for a sold unit). */
  hide?: string[];
}

/** A floor of the building between two plan angles (degrees round it); on a
 *  "faces" tower, between two places across its faces (0–100 the first face,
 *  100–200 the second, …). */
export interface OrbitSlot {
  /** 1 = the lowest floor of the model. */
  floor: number;
  from: number;
  to: number;
}

export interface SceneFilm {
  id: string;
  label: string;
  video: string;
  /** Shown until the video plays, and as its preview card. */
  poster?: string;
  /** The card's icon (default "film"). */
  icon?: "drone" | "night" | "film";
}

export interface Orbit {
  video: string;
  /** Frames in the video. */
  frames: number;
  /** The building as filmed (lib/orbit.mjs), a stack of `floors` floors
   *  thinning downwards by `spacing`, measured at key frames (percent).
   *  Oval (default): plan `ratio` (depth / width), the camera's angle round it
   *  at frame f = turn[0] + turn[1] × f (degrees), and per key the top and
   *  bottom slab and [y, left, right] edges. "faces" (a boxy building): per
   *  key the `corners` [x, top, bottom] of its faces, left to right (a fourth
   *  value, x at the bottom, leans a corner when the camera looks up).
   *  Leave it out for a clip without units (a drone fly-past, a night view). */
  tower?: {
    shape?: "oval" | "faces";
    floors: number;
    ratio?: number;
    turn?: [number, number];
    spacing: number;
    keys: {
      frame: number;
      top?: number;
      bottom?: number;
      edges?: [number, number, number][];
      corners?: ([number, number, number] | [number, number, number, number])[];
      /** "faces": floor spacing here, one number or one per face (default the tower's). */
      spacing?: number | number[];
      /** "faces": measured floor lines, per corner [top, middle, bottom] slab y (percent);
       *  a perspective spacing runs through them (replaces `spacing`). */
      lines?: number[][];
      /** "faces": per face [crease 0–1 across, how far its floor lines bend off straight
       *  there at the top, middle and bottom slab (percent)]: a corner of two facets. */
      bows?: number[][];
    }[];
    /** Oval: how floors curve on screen, measured per frame (`at`: [height
     *  0–1 from the top slab, bow, tilt] in percent of the frame). */
    bends?: { frame: number; at: [number, number, number][] }[];
  };
}
