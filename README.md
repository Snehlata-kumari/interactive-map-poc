# Interactive Map Platform

A reusable "zoom into the map" viewer for real-estate sales: city → masterplan →
phase → plot → floor plan. A new project is **new images + a new
`data/project.json`**. You don't need new code or new pages.

> **Not a developer?** Use [HANDOVER.md](HANDOVER.md): copy-paste prompts for
> Claude Code that cover every task, from setup to swapping in a new project.
>
> **Developer docs** (one page, npm-package style): open `/documentation` on the
> running site. Source: `app/documentation/page.tsx` + `components/docs/`. Keep it
> in sync with this README.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
npm run lint         # eslint
npm run type-check   # tsc
npm run import-editor -- ~/Downloads/new-project.json   # shapes + images from the SVG editor
npm run poc:seed     # demo data for Maserati Island (/poc), skips existing files
npm run verdes:build # Verdes by Haven, from the Dubai Explorer's data and photos
npm run poc:assets   # POC placeholders + stakeholder asset list and data sheet
```

## How it fits together

```
data/project.json ──┐                       ┌─ /api/project  (BFF: project.json + content API)
   (geometry +      ├─ CONTENT_SOURCE=local │
    default data)   │  or =api ─────────────┼─ /api/units    (BFF: live status/price)
                    ▼                       │
            ProjectProvider ──► SceneView ──► MapStage (pan/zoom) + HotspotLayer (SVG)
                                         ├─► MarkerLayer, FilterPanel, InfoCard, TopBar
                                         └─► SVG placement tool ("Align SVG" switch)
```

- **Shapes always come from `data/project.json`.** Points are `[x, y]` percentages
  (0–100) of the scene image, so they fit any screen.
- **Text, images, icons and unit data can come from an API** (see *Content from an API*).
- A scene's URL is the path you took to it: `/`, `/masterplan`, `/masterplan/phase-1`.
  A scene linked from several places (one floor plan used by two buildings) keeps
  the route you came by, so the breadcrumb and Back return the way you came.
  `parent` is only the default route, for a scene opened directly.

Right now the main `data/project.json` is empty and `/` opens the four POCs
(`/poc`, see *POCs*). Import or write a project and `/` shows it again.

## `data/project.json`

Types with comments: `lib/schema.ts`. The format is versioned as the project
contract (`contract/`, see its README): `npm run contract:check` validates every
project file. The shape:

```jsonc
{
  "name": "New Project",
  "rootScene": "overview",                   // the scene at "/"
  "theme": { "brand": "#0f766e" },           // optional brand colour
  "categories": {                            // filters + colours
    "status": { "label": "Status", "options": [
      { "value": "available", "label": "Available", "color": "#16a34a" } ] }
  },
  "values": { "area": { "label": "Plot area", "unit": "m²" } },   // numbers: card rows + range filters
  "scenes": [{
    "id": "zone-1", "parent": "masterplan", "title": "Zone 1",
    "image": "/projects/new-project/zone-1.webp", "size": [3465, 2131],
    "fit": "contain",                        // "cover" (default) | "contain"
    // "focus": [50, 25],                    // opens centred here (image %), default the centre
    // "flip": true,                         // image/video shown mirrored (hotspots as shown)
    "hotspotStyle": "fill",                  // "fill" | "outline" | "hidden"
    // "hotspotColor": "#DB324D",           // tints "outline" zones (soft wash, deeper on hover)
    "colorBy": "status",                     // colour + legend (only values used in the scene; hidden on desktop when the sidebar filters by that category, its checkboxes show the colours); changing another coloured category filter, or the legend switch, recolours by that category
    "filters": { "categories": ["status"], "ranges": ["area"], "search": true },  // no box ticked = no filter (all show); ticking boxes shows only those; counts and slider ends follow the other filters
    "hotspots": [{
      "id": "A-002", "label": "Building 1",
      "points": [[14.55, 83.86], [15.47, 88.35], [20.1, 87.2], [19.3, 82.9]],
      "categories": { "status": "available" }, "values": { "area": 900 },  // a "floor" value also shows as "Floor 12" on hover
      "link": "building-1",                  // zoom into a scene, or "href": "https://…"
      // "style": "outline",                 // this shape only: overrides the scene's hotspotStyle
      "info": { "title": "…", "image": "…", "description": "…",
                "rows": [{ "label": "View", "value": "Park" }],
                "cta": { "label": "Brochure", "href": "https://…" } }
    }],
    "markers": [{ "id": "school", "label": "School", "point": [40, 40],
                  "icon": "/projects/x/school.png", "info": { "description": "…" } }]
    // A marker with "link" can be a rich callout (photo card on a line to the spot):
    // "callout": { "image": "/projects/x/tower.webp", "subtitle": "Six storeys", "cta": "Explore floors" }
  }]
}
```

**Optional extras** (all generic, used by the POCs; types in `lib/schema.ts`):

- Project: `about` (developer, location, tagline, description, `facts`, `brochure`,
  `demo: true` marks placeholder data; not shown to visitors), `contact` (`phone`, `whatsapp`, `email`),
  `gallery` (media list), `markerCategories` (marker groups with colour and
  `compact` pins → a show/hide bar; `landmark: true` + `icon` draws each marker as a white outline icon with its name in capitals under it, Bloom-map style, and its card gets the icon on a band of the category colour when it has no photo), `amenities` (id → label), `nearby`
  (`{ label, distance, category }`), `paymentPlans` (`{ name, steps: [{ label, value }] }`).
  A value field can have a `prefix` (`"AED"` → "AED 3,412,790").
- Scene: `views` (Day / Night images on the same geometry), `floor` (floor
  picker across the floors of a building), `films` (`[{ id, label, video, poster? }]`: a
  strip of preview cards at the bottom centre (Interactive first, then each film with its poster and an
  `icon`: `drone`, `night` or `film`) plays one over the scene, e.g. a drone fly-past or a night clip), `showLabels` (always show hotspot labels; `labelStyle: "callout"` puts each on a card up above
  its shape, on a thin line down to its top, with what it opens, e.g. "96 units · 57 available": for towers on a skyline photo),
  `markerFilter` (the show/hide bar for the marker categories at the bottom: by default from two categories; `true` for one too, `false` never),
  `hotspotStyle: "invisible"` (never drawn, no ring or hover label, still clickable and focusable:
  a photo you click into, e.g. Al Metlaa's villa), `hotspotRings` (`true`: a blinking marker in `hotspotColor` with the zone's name above it marks each zone's centre; the
  shape shows on hover of the marker or the area, e.g. a city on a world map, plot areas on an aerial;
  with `hotspotOpacity` the zones stay washed in `hotspotColor`),
  `hotspotBlink: true` (the shapes fade in and out together, steady while hovered; e.g. the UAE POC's Cluster MT07 villas),
  `hotspotOpacity` (`{ rest, lit }`, 0–1: "fill" shapes' or tinted "outline" zones' strength at rest / hovered, e.g. light
  floor bands over a building render), `palette` (`{ "status": { "available": "#84cc16", … } }`: this scene's own category colours,
  for a photo where the project's colours blend in), `details` (a villa's page, Al Metlaa style: a bar at the bottom of the scene with the plot
  and **View details**, opening a full page with a side menu: Overview (photo with status badge,
  `stats` tiles, `specs` and `location` tables), Floor plan (`plan` image; `planScene` = the
  clickable plan scene), Cutsheet (`cutsheet` PDF), Explore VR (`tour`: 360° "tour" media with
  their doorway `links`, walked in the page), Interior and Gallery (photo lists);
  `demo: true` marks it as sample content (not shown); see the UAE POC's `villa-6bed` scene; the same object as a unit
  card's `info.details` makes that card's **View details** open this page for the unit:
  `kind: "unit"` words it for an apartment, and `onFloor` (`{ image, size, outline }`: the whole
  floor plan and the unit's outline on it, image percent) adds Floor plan's **Unit Layout / On the
  Floor** switch; see Coral Bay's floor plans),
  `video` (a looping MP4 drawn behind the hotspots, e.g. a building façade; `image`
  is its poster, `size` the video's size; a video scene fills the screen and its
  filters float over it as a card that folds away), `audio` (a looping MP3 of ambient sound; a
  Sound button turns it on, off by default, and the choice carries to the next scene), `angles` (`[{ label, scene }]`: the same
  place from other sides, shown as **Change View** links; list every side, this
  scene included, on each of them; a floor opens from every side of its building),
  `orbit` (`{ video, frames, tower }`: a video of the camera circling the
  building, frame 0 being the scene's image; dragging sideways scrubs it so
  the building turns, the arrow buttons move it by an eighth, and it stops at
  the video's ends. `tower` describes the building as filmed: `floors`, floor
  `spacing` and measured `keys`; for a round/oval tower its plan's `ratio` and
  the camera's angle `turn: [start, per frame]` and optionally `bends` (how its
  floors curve on screen, measured per frame), for a boxy one `shape:
  "faces"` and per key the `corners` of its faces (`[x, top, bottom]`, plus x at the
  bottom when the camera looks up and the corners lean; a key's `spacing`, one number or one
  per face, overrides the floor spacing there, e.g. for a glass face seen up close). `tower` can be left out for a
  clip without units. A hotspot with a `slot`
  (`{ floor, from, to }`: a floor between two angles round the building, or on
  a "faces" tower between two places across its faces, 0–100 the first face,
  100–200 the second, …) is drawn on the building in every frame and hidden
  while it faces away; its `points` are just its outline on frame 0. Made by the Maserati Island build script;
  `NEXT_PUBLIC_ORBIT_AUTOPLAY=1` in `.env.local` makes every orbit view turn by itself, back and forth,
  pausing while the visitor drags, zooms in or has a unit open; unset or `0`, it only turns when dragged),
  `explore` (label of a card button that zooms onto the clicked unit, e.g.
  "Explore Plan" on a furnished floor plan; the unit then fills the screen, joins the breadcrumb and
  keeps its facts in a panel, with *Zoom Out* (or Esc / Back) and *Enter VR* at the bottom).
- Marker or hotspot: `color` (`#rrggbb`, its own colour instead of its category's). A marker category's `pulse` (`true` / `false`): its pins ripple or not.
  One place's label: `labelStyle` on a hotspot (`none`, `tag`, `callout`, instead of the scene's), `style` on a marker (`label`, `badge`, `glyph`, `dot`, instead of its category's).
- Marker: `category`, `icon`. Card (`info`): `tag` (short status beside the category, e.g. "Opening Q4 2028"), `details` (the unit's full page, as a scene's `details`; replaces the property sheet), `media` (`[{ type: "image" | "video" | "tour" | "pdf" | "model", src, label }]`
  → buttons such as *Enter VR* / *Unit plan*; a `model` is a 3D file (.glb / .gltf) to turn and zoom; a tour image is an equirectangular
  360° picture, an http `src` is embedded; items labelled "Enter VR · Kitchen",
  "Enter VR · Bedroom"… share one *Enter VR* button and become rooms in the VR view, which
  fills the screen under the map's breadcrumb (… › Floor › Unit › Room) with the card's first four
  rows in a panel and the rooms as buttons along the bottom; `start: true` on one of them
  picks the room it opens in, otherwise the first; a tour's `yaw` is the direction it opens facing and its
  `links` (`[{ to: "<another item's label>", yaw, pitch? }]`, degrees from the photo's centre, right is +,
  pitch default −20) are doorways drawn as rings: click one, or click toward it, to walk into that room),
  `gallery` (photos) and `amenities`
  (ids): with either, the card offers a full **View details** page.

**What a click does:** it opens the details card if the hotspot has `info`, or
categories / values and no `link`. Otherwise it zooms into `link` (a coloured
façade unit goes straight to its floor), or opens `href`, or just zooms closer. The card's **Explore** button follows `link` or `href`.

In dev, mistakes in the file (a bad parent, a link to a missing scene, a point
outside 0–100) are listed in the browser console.

### Routes and pin looks

`scenes[].routes` joins two places of a picture (marker or hotspot ids): picking `to` draws the
way from `from`, with its card saying how and how long; two starts or two ways become a choice.
`distance` (km) and `minutes` are the project's own figures. `routes` at the top of the file sets
`showTime`, `showDistance`, `unit` (`km` / `mi`), `color`, `width`, `dashed`, `animate` or
`visible: false`; one route can have its own `color`. A marker group's `style` (`label`, `badge`,
`glyph`, `dot`) and `size` set how its pins look; `icon` is a file or `builtin:<name>`
(`contract/icons.ts`). Coral Bay's Dubai photo is the example.

### Layout (`ui`)

`ui` in `project.json` hides or moves the filter, search, legend, marker groups,
floor picker, zoom buttons, project tools, breadcrumb and details card, with
separate settings for phones. Leave it out for the standard layout. Every
setting is listed in `contract/README.md`; `data/pocs/coral-bay/project.json` has
the standard layout written out (its build script `scripts/pocs/coral-bay/build.mjs`
holds the same block: change both).

`"unitList": { "visible": true }` adds a **Units** tab to the filter panel: the
units the filters leave, sorted by name or price; a row does what a click on the
map does. Off by default; on for UAE and Coral Bay.

**One page for many units:** outlines can link to the same scene with `details`
(every 4-bedroom villa does). The page then shows the unit it was opened from
(`?unit=<outline id>` in the URL): its name, status, price and numbers. Pictures and plan are
the type's; the cutsheet shows only for the unit named in the page's `unitRef`.

## Making a new project

**From the SVG editor (recommended).** Draw the scenes and shapes in the editor
(svg-footprint-generator). Choose **JSON ▾ → Download backup (project +
images)**, then run:

```bash
npm run import-editor -- ~/Downloads/<project>.json
```

- **Images:** saved as WebP (at most 4000 px wide) in `public/projects/<project>/`.
- **Scenes:** each one's parent is the scene whose shape links to it, and its title
  is the editor's scene title and its id (URL) comes from the editor's scene id.
  The start scene becomes `overview`, titled with the project title.
- **Shapes:** polygons become hotspots and pins become markers.
- **Plot details:** the Excel sheet loaded in the editor (`details`) is matched
  to plots: a row matches when its key, `hotspotId` or `plotLabel` equals the
  shape's id or label (any case). Status and typology become filterable
  categories (status gets default colours), plot area / GFA / parking become
  numbers with range filters, and every other column becomes a line on the
  plot's card. Each map whose plots got data is coloured by status and gets
  filters and search.
- **Apartments:** extra columns the editor keeps as they are. **Unit Type**
  (Studio, 1 Bedroom, 2 Bedroom, 2 Bedroom + M, 3 Bedroom + M, 4 Bedroom + M)
  becomes the type, in that order and with ICTReD's colours; **Sellable Area
  (sq m)** and **Price (AED)** become numbers. A map of units is then coloured
  by type and gets ICTReD's Juman 1 filters: Type and a Sellable area slider.
  Don't name the type column "Type" or "Typology": the editor takes those for
  its villa typology and rejects apartment types.
- **Sample data:** `data/samples/juman-1/` holds made-up data for one building
  on the pattern of ICTReD's Juman 1 (108 units, 9 floors): `juman-1-units.xlsx`
  to load in the editor (Plot details; it reads the first sheet, *Units*) and
  `details.json`, the same rows as the editor stores them. Name each unit's
  shape `J1-101` or `101`. Rebuild both with `node scripts/samples/juman-1.mjs`. The import prints how many rows matched on each map, and
  lists rows that matched nothing. The editor's own colour labels aren't imported.

**Re-importing keeps your data.** For every scene, hotspot and marker with the
same id, only the geometry (points, image, size) is replaced. Titles, colours,
filters and cards stay. A plot with an Excel row in the editor takes that
row's values (status, numbers, card lines); card lines you added yourself stay.
Filters are only set up on a map the first time its plots get data, so filters
you changed later are left alone. The old file is saved as
`data/project.previous.json`.

**Starting empty.** If `data/project.json` is missing, `npm run dev`, `build`
and `type-check` write an empty project first, and the site shows "No map data
yet" instead of breaking. If `rootScene` isn't one of the scenes, the site says
so. Importing into an empty project counts as a clean import. If you delete or
move the file while `npm run dev` is running, an empty one is written again
straight away. An empty or partial file (`{}`) also counts as an empty project.
`/documentation` never reads `project.json`, so it always works.

**By hand.** Put the images in `public/<project>/` (WebP, around 4000 px wide)
and write `data/project.json`. Points are percentages of the image:
`x / imageWidth × 100`, `y / imageHeight × 100`.

### Aligning an SVG layer (the "Align SVG" switch)

Use this for plots traced in Figma, Illustrator or Inkscape, at any size or
position. It works whatever coordinate system the SVG was drawn in.

1. Turn on **Align SVG**, the switch at the bottom left (or press Alt+Shift+P).
   It's there in `npm run dev` (hide it there with
   `NEXT_PUBLIC_SVG_PLACEMENT=0`); a production build needs
   `NEXT_PUBLIC_SVG_PLACEMENT=1`.
2. Open the scene, then use **Load SVG…** in the panel. Every path, polygon and
   rect becomes a yellow shape inside a box.
3. Drag the box to move it, and drag a corner to resize it (hold Alt/Option to
   resize from the centre). Pan and zoom the map to check the fit closely.
4. **Copy hotspots** gives the shapes as `[{ "id": "zone-1-001", "points": [...] }, …]`.
   Paste them into the scene's `hotspots`, then rename the ids and add labels and data.
   **Copy box** gives the box itself. **Reset** puts the box back; **Unload**
   removes the SVG.

The box and the SVG are remembered per scene in your browser. Flatten element
`transform`s before exporting ("Object to path"), and note that curves are
reduced to their end points.

## POCs (`/poc`)

Five showcase projects run on the same viewer and data format, each with its
own file. A switcher at the top right of their screens jumps between them. The
Dubai Explorer beside them is the hand-built Phase-1 property experience: its
own pages, not a project.json (see below).

| POC | Modelled on | Data | Images |
|---|---|---|---|
| `/poc/uae` | Bloom Holding, almetlaa.bloomholding.com | `data/pocs/uae/project.json` | `public/projects/uae/` |
| `/poc/lumen-ridge` | ICTReD, ictred.ae/project (how it works only) | `data/pocs/lumen-ridge/project.json` | `public/projects/lumen-ridge/` |
| `/poc/maserati-island` | SAMANA Collecta, samana-collecta.com/experience | `data/pocs/maserati-island/project.json` | `public/projects/maserati-island/` |
| `/poc/coral-bay` | Bloom map-plot demo (map-plot-dev.appskeeper.in/c3d9): floors first | `data/pocs/coral-bay/project.json` (built by `scripts/pocs/coral-bay/build.mjs`) | `public/projects/coral-bay/` |
| `/poc/verdes-by-haven` | Dubai Explorer (below) | `data/pocs/verdes-by-haven/project.json` (built by `npm run verdes:build`) | `public/projects/verdes-by-haven/` and the Dubai Explorer's |
| `/poc/dubai-explorer` | Phase-1 property experience (no reference) | code in `components/dubai/` | `public/uae/`, `public/palm-jumeirah/`, `public/dubai-marina/` |

**Verdes by Haven**: UAE map → Palm Jumeirah → eleven towers on one Dubai Marina
photo, coloured by stage → a tower in up to three real photos (Change View) with
its floors marked → floor plan (floor picker, filters, unit list) → apartment
plan, photos and 360° rooms. `npm run verdes:build` makes it from the Dubai
Explorer's own towers, floors, plans and photos, then `npm run reference:build`
makes its API data. A floor hidden behind other buildings in the photos opens
from the floor picker. Units and prices are samples; photo credits are in
`docs/pocs/verdes-by-haven/CREDITS.md`.

**Dubai Explorer** is that experience as it was first built (from the
`feature/phase-1-property-experience` branch), with what the data-driven viewer
doesn't have: the drone tour, the animated Palm and pins inside the 360° rooms.
It is code, not data: pages in `app/poc/dubai-explorer/`, components in
`components/dubai/` (towers, floors and apartments in `marina/buildings.ts`,
`building/floors.ts`, `apartment/plans.ts`; URLs in `routes.ts`). Its old
addresses under `/poc/verdes-by-haven/` redirect.

**Coral Bay Residences** (fictional) focuses on a building's floors: UAE map → Jumeirah
location with landmark icons → two island residences (the team's renders) where each floor
is a light band on the façade (`hotspotOpacity`); a click on a floor opens its floor
plan straight away, with every residence by type and status (floor picker) → residence card (unit plan,
photos, 360° tour, full details page). `node scripts/pocs/coral-bay/build.mjs` rebuilds it:
`plan.mjs` draws each floor from the same geometry the unit outlines and areas come from;
statuses and prices are sample data. Credits: `docs/pocs/coral-bay/CREDITS.md`.

**UAE** (formerly `al-metlaa`) is the platform's first project (the SVG-editor import that was
`data/project.json`), now the stakeholder demo of Bloom Holding's Al Metlaa villa community in
Al Ain: UAE map → masterplan (`/poc/uae/masterplan`; scenes `town-centre`, `lakeside`,
`garden-district` → `cluster-mt05` / `cluster-mt07` → `villa-4bed` / `villa-6bed` → plans,
Town Centre → `residences`) (Town Centre, Lakeside and Garden districts, community
amenities on the map) → district → cluster (plots by status, price filter) or the Town
Centre apartments → villa façade with its details page → floor plans. Plot numbers,
areas, GFA, cluster sizes and the villa mix are the real project's; prices, statuses,
handover and payment plans are samples (marked `about.demo`, not shown to visitors).

**Maserati Island** (SAMANA Collecta) is seeded from `scripts/pocs/specs/maserati-island.mjs`
(`npm run poc:seed -- maserati-island --force`). It opens on the same UAE map as
Coral Bay and Lumen Ridge (Maserati Island pinned on The World Islands, Dubai and Abu Dhabi
with cards), whose pin leads to the Dubai Marina photo. Each building opens on the
team's drone video circling a tower ("rotating-building.mp4", ~150° round it):
drag sideways (or use the arrows) and the building turns, with its units (40
floors × 4, coloured by type) drawn on it in every frame. `node
scripts/pocs/maserati-island/build.mjs [video.mp4]` re-encodes the video for
dragging (1080×1920, a key frame every 3 frames; headless Chrome WebCodecs, no
ffmpeg) to `videos/rotating-building.mp4` and saves its first frame as
`buildings/tower.webp`. The tower's floors and outline were measured by hand on
its frames (`scripts/pocs/maserati-island/tower.mjs`); how the floors curve on
screen is measured from the frames by `node scripts/pocs/maserati-island/bends.mjs`
(writes `tower-bends.json`, read by `tower.mjs`). A new video needs new
measurements; then re-run `bends.mjs` and copy the tower into project.json. All six buildings use this one video. To compare, Mistral also
has a second view, `mistral-2` (opened from its own tower on the first screen): the team's
"corporate-tower.mp4" (a boxy office tower filmed from street level, its 16 floors
numbered 1–16, measured as faces in `tower-3.mjs`), with an Interactive / Drone /
Night / Night View 2 preview strip at the bottom (scene `films`: the team's
"corporate-tower-drone.mp4", "-night.mp4" and "-night-view2.mp4", played over the
building with the player's controls; "Interactive" goes back to the units); `build.mjs 2` rebuilds those four videos. The other images are placeholders.

**Lumen Ridge** is a fictional project that works like ICTReD's experience but
uses none of its files: the UAE map (the same satellite map and landmark icons as Coral Bay;
Lumen Ridge pinned on Dubai Marina, Dubai and Abu Dhabi with cards), whose Lumen Ridge pin opens the *Day View* of the city (`assets/marina.webp`, the team's photo of Dubai Marina
towards the Palm, Towers B and C outlined from paths drawn on the 6000 × 4000 original), with a *Day View 2*
(the team's aerial photo, `scripts/pocs/lumen-ridge/assets/city.webp`;
licence to confirm before public use; Towers B and C and nearby places) and a *Night View*
(the team's night photo, `assets/city-night.webp`, Towers B, C and E traced again and outlined in cyan), a district photo with all five towers and
Phase 2, two façade views per tower (*Change View*), each a
clean, unedited video filmed from a fixed camera (so the units never
move; Towers B and C use the team's own clips, `assets/tower-b.mp4` and
`assets/tower-c.mp4` (committed with the other videos), each tower's Front View,
with the other tower's clip, as filmed, as its Back View) with its units coloured by status and an ambient sound behind a mute button,
an illustrative floor plan per tower (drawn by the build script), 823 made-up
units (type, status, areas, price) and a sample 360° apartment (four rooms).
The photos, films and 360° rooms are free stock (Pexels licence / CC0), listed
with their sources in `docs/pocs/lumen-ridge/CREDITS.md`. It's built by
`node scripts/pocs/lumen-ridge/build.mjs` (needs Google Chrome to grab each
façade video's first frame as its still), which downloads any missing stock
file into `.cache/lumen-ridge/` and replaces `public/projects/lumen-ridge/` and
its `project.json` (change the towers, units or prices in that script, not in
the JSON). The films and façade videos (`public/projects/*/videos/`, ~115 MB) are committed;
the script's stock downloads (`.cache/`) are not, and are fetched again on a re-run. The sales contact is a
placeholder.

The other two are **demo**: the facts read from each reference (buildings, unit
types, sizes, prices, payment plans) on fictional inventory and placeholder images.

- `npm run poc:seed [-- <slug>] [--force]` writes a demo POC's `project.json` from
  `scripts/pocs/specs/<slug>.mjs` (Lumen Ridge has no spec: it has its own build script). An existing file is skipped unless `--force`
  (the old one is kept as `project.previous.json`). Don't re-seed a POC that has
  been edited by hand or has real data.
- `npm run poc:assets [-- <slug>]` draws a labelled placeholder for every
  missing image (never over a real file), and writes the stakeholder pack in
  `docs/pocs/<slug>/`: `ASSETS.md` and `assets.csv` (every file to supply,
  where to save it, what it's used for) and `data-request.xlsx` (project,
  buildings, units, amenities, nearby, payment plans, assets; prefilled with
  the demo values). The Units sheet uses the SVG editor's `details` column
  names (`hotspotId`, `plotLabel`, `status`, `mdTypology`, `mdPlotArea`).
- Assets go in folders by kind: `location/`, `masterplan/`, `buildings/`,
  `floors/`, `plans/`, `units/`, `amenities/`, `gallery/`, `tours/`,
  `videos/`, `brochures/`. A real file saved at a placeholder's path replaces it.
- A POC is added by its folder `data/pocs/<slug>/` and an entry in
  `data/pocs/pocs.json` (card text); no code. Add it to
  `scripts/pocs/slugs.mjs` too if it has a seed spec. Templates (what kind of
  project a file is, the data and files it needs) belong to the editor repo
  (`templates/`, `npm run templates:check` there); this site only reads the
  project contract.
- `npm run import-editor` still writes only `data/project.json`; importing
  editor geometry into a POC is the next step for the editor and importer.

## The client's project, and shipping it

The site renders one project at `/`: `data/project.json`. It is configured in
the editor (`interactive-map-editor`) and pulled from there:

```bash
npm run project:pull -- <name>                    # from the editor at http://localhost:3001 (or EDITOR_URL)
npm run project:pull -- <name> --from <editor URL> --dry-run
```

It reads the editor's `GET /api/projects/<name>?format=contract`, checks it
against the contract (nothing is written if it fails), writes
`data/project.json` and downloads the files it uses into `public/` at the
same paths (unchanged files are left alone; files the editor doesn't have are
listed). The showcase POCs (`/poc`) stay in this repo for reference.

For a client, ship only their project:

```bash
npm run client:package -- --out ../client-site
cd ../client-site && npm ci && npm run build
```

writes a copy of this repo without the showcase POCs, their data, media,
build scripts and docs, the editor preview and the npm scripts that run them
(`client-package.json` lists what is left out), and with only the files
`data/project.json` uses from `public/`. It refuses an empty or invalid
project, a non-empty `--out`, and a kept file that imports a left-out one.

## Preview a project from the editor (`/preview/<id>`)

With the editor (`interactive-map-editor`) running too, `/preview/<id>` shows
one of its projects with this site's viewer, fetched on every load from the
editor's `GET /api/projects/<id>?format=contract` (`lib/preview.ts`): save in
the editor, reload here. `<id>` is a name from the editor's `/api/projects`
(e.g. `poc-coral-bay`), or `current` for the project open there. A POC project
comes as stored; an editor-only project is converted (its categories become
colours). Files this site's `public/` doesn't have are passed through from the
editor by `/preview-media/…` (same origin, so videos and images work). A
contract error shows in the banner at the bottom. `EDITOR_URL` (default
`http://localhost:3001`) says where the editor runs; previews are off in a
production build unless `PREVIEW=1`. No code is shared between the repos: only
HTTP and the contract.

**On the deployed sites:** set `EDITOR_URL` to the deployed editor and `PREVIEW=1`. The
editor's **View on POC** button then opens `/preview/live-…`, a project made in someone's
browser. An open preview follows each save in the editor by itself (`components/preview-live.tsx`
asks `/preview-version/<id>` every 4 seconds while visible).

## Content from an API (`NEXT_PUBLIC_CONTENT_SOURCE=api`)

Copy `.env.example` to `.env.local`. With `api`, the browser asks the BFF
(Backend for Frontend: the site's own `app/api/*` endpoints). The BFF calls the
upstream APIs, converts their responses, caches them, and keeps serving the last
good copy if they fail:

| Endpoint | Upstream (server-only env) | Without a URL | Cache |
|---|---|---|---|
| `/api/project` | `CONTENT_API_URL` (+ `CONTENT_API_TOKEN`) | `data/mock-content.json` | 60 s |
| `/api/units` | `UNITS_API_URL` (+ `UNITS_API_TOKEN`) | `data/mock-units.json` | 30 s |

- **Content** is a `ContentPatch` (`lib/schema.ts`): titles and images per scene,
  labels/data/`info` per `"sceneId/hotspotId"`, and labels/icons/`info` per
  `"sceneId/markerId"`. It is laid over `project.json`. An entry with no matching
  shape is ignored.
- **Units** are a list: `{ "id": "p1-001", "scene": "phase-1", "status": "sold", "price": 3200000 }`.
  Text fields become categories and number fields become values. The browser
  refreshes them every 60 s.
- **A different CMS** only needs its shape mapped in `normalizeContent`
  (`lib/server/content.ts`). A different units API needs settings, not code (below).
- Images from another host must be listed in `IMAGE_HOSTS`.
- If the BFF is down, the site shows plain `project.json`.

`local` mode needs no server code at all. It suits static hosting, or clients
whose setup can't run server-side routes.

## A client's own units API (`dataSource`)

Every client's API is different, so the project file describes it. This works
in both modes, for the main project and for each POC; without a `dataSource`, or
without an address, the project shows its saved data as always.

```json
"dataSource": {
  "units": {
    "auth": "bearer",
    "list": "units",
    "matchBy": "unitLabel",
    "fields": {
      "status": { "from": "status", "map": { "Hold": "blocked" } },
      "area":   { "from": "plotArea" },
      "price":  { "from": "pricing.net", "showWhen": { "status": ["available"] } }
    }
  }
}
```

1. **Link the shapes:** give each hotspot (and `details` page) the client's own
   reference as `unitRef`, e.g. `"unitRef": "MT-P7-020"`. `matchBy` names the API
   field it is compared with. Several shapes may share one unit.
2. **Map the fields:** each key is one of the project's `categories` or `values`.
   Text equal to an option's value or label (any case) needs no `map`. `showWhen`
   holds a field back unless the unit is in that state.
3. **Address and token** go in the server's environment: `UNITS_API_URL` and
   `UNITS_API_TOKEN` for the main project, with the slug added for a POC
   (`UNITS_API_URL_UAE`). `url` may also be in the file; a token never may.
4. **Check it:** `npm run units:check -- uae` calls the API, `-- uae --sample
   response.json` reads a saved response. Keep real responses out of the repo.

| Setting | Values |
|---|---|
| `auth` | `none` (default), `bearer`, `api-key` (sent in `header`, default `X-API-Key`) |
| `list` | Path to the list; left out when the response is the list |
| `paging` | `{ "type": "page", "param": "page" }`, `{ "type": "offset", "param": "skip" }` (both take `sizeParam` + `size`), or `{ "type": "next", "path": "links.next" }` |

The browser asks `/api/units` or `/api/poc/<slug>/units` every 60 s and only ever
gets linked units and mapped fields. Until the first answer the live fields are
left out, so no saved price flashes up. If the API fails, the last good units
stay (the saved data if there are none). Text that matches no option shows as
sent, in grey, and the server log says so. Not covered: OAuth, GraphQL, and
APIs that must do the filtering themselves. `/preview` shows saved data only.

A unit's full page (`info.details`) takes its status and numbers from its outline, so
imported or live data shows on both.

`"link": "id"` also links every outline with live data by its own id, for projects
where the shape ids are the API's (no `unitRef` needed).

### The standard, and the reference API

`contract/units-api.ts` is the API we ask new clients for (guide: the editor repo's
`client-kit/UNITS-API.md`); `standardSource(project)` gives the `dataSource` for it.
This site runs one with made-up units:
`/api/reference/v1/projects/<slug>/units`, token `reference-demo-token`.

To run the POCs live on it, set `REFERENCE_API_URL` to this server's own address
(`.env.example`). Change a status in `data/reference-api/<slug>.json` and it shows on
the map within two minutes. `npm run reference:build` makes that data from the POCs,
keeping edited statuses and prices. UAE's cluster MT05 (56 villas outlined on
`public/projects/uae/city-4.webp`) is made by `node scripts/pocs/uae/cluster-mt05.mjs`. UAE's cutsheet PDF keeps its sample price.

## What's in Phase 1

| Plan item | Where |
|---|---|
| Next.js + TypeScript + Tailwind, reusable components | `app/`, `components/` |
| Design system | tokens `app/globals.css`, primitives `components/ui/`, icons `components/ui/icons.tsx` |
| BFF (aggregation, normalisation, caching, errors) | `app/api/*`, `lib/server/` |
| Data schema | `lib/schema.ts`, `data/project.json`, contract and validator `contract/` |
| Map viewer (zoom, pan, navigation) | `components/map/map-stage.tsx`, `components/scene/` |
| SVG hotspots, highlight, tooltip, card | `hotspot-layer.tsx`, `marker-layer.tsx`, `info-card.tsx` |
| Dynamic filters | `filter-panel.tsx`, `lib/filters.ts` |
| Responsive + accessibility | side panels on desktop, sheets on mobile; keyboard-operable map |
| Image optimisation | `next/image` with sizes, priority, a full-resolution layer loaded only on zoom |
| SVG placeholder / placement tool | `components/svg-placement/` (switch in `app/layout.tsx`); editor import `scripts/import-editor.mjs` |

**Keyboard:** Tab reaches every hotspot and pin. Enter or Space opens it.
`+` / `−` / `0` zoom, the arrow keys pan, and Esc closes the card.
