import { Code } from "../atoms";
import { Bullets, Callout, CodeBlock, FieldTable, Steps } from "../molecules";
import { Section } from "./section";

export function ProjectData() {
  return (
    <>
      <Section id="project-file">
        <p>Lives at <Code>data/project.json</Code>. Full types with comments: <Code>lib/schema.ts</Code>.</p>
        <CodeBlock>{`{
  "name": "New Project",
  "rootScene": "overview",
  "theme": { "brand": "#0f766e" },
  "categories": { "status": { "label": "Status", "options": [
    { "value": "available", "label": "Available", "color": "#16a34a" } ] } },
  "values": { "area": { "label": "Plot area", "unit": "m²" } },
  "scenes": []
}`}</CodeBlock>
        <FieldTable
          head={["Field", "Required", "Description"]}
          rows={[
            ["name", "yes", "Project name (page title)."],
            ["rootScene", "yes", <>Id of the scene shown at <Code>/</Code>.</>],
            ["theme.brand", "no", "Brand colour for buttons and highlights."],
            ["categories", "no", "Text dimensions (status, type…) for colours and filters."],
            ["values", "no", <>Number fields (area, price…) for card rows and range filters. <Code>prefix</Code> writes e.g. <Code>AED 3,412,790</Code>.</>],
            ["about", "no", <>Project facts for the <b>About</b> panel: developer, location, tagline, description, <Code>facts</Code>, brochure, <Code>demo</Code> (marks placeholder data; not shown).</>],
            ["contact", "no", <><Code>phone</Code> / <Code>whatsapp</Code> / <Code>email</Code>: contact links in the About panel, Enquire now.</>],
            ["gallery", "no", <>Project media (<Code>image</Code>, <Code>video</Code>, <Code>tour</Code>, <Code>pdf</Code>) behind the toolbar&apos;s Gallery button.</>],
            ["markerCategories", "no", <>Marker groups (Landmarks, Pools…): colour, <Code>compact</Code> round pins, <Code>landmark</Code> + <Code>icon</Code> map-style icons with a caption, and a show/hide bar.</>],
            ["amenities / nearby", "no", "Amenity labels by id, and nearby places with travel time, for the unit details page."],
            ["paymentPlans", "no", "Named plans with their instalments (About panel and unit details)."],
            ["scenes", "yes", "List of scenes."],
          ]}
        />
      </Section>

      <Section id="scenes">
        <CodeBlock>{`{
  "id": "zone-1", "parent": "masterplan", "title": "Zone 1",
  "image": "/projects/new-project/zone-1.webp", "size": [3465, 2131],
  "fit": "contain", "hotspotStyle": "fill", "colorBy": "status",
  "filters": { "categories": ["status"], "ranges": ["area"], "search": true },
  "hotspots": [], "markers": []
}`}</CodeBlock>
        <FieldTable
          head={["Field", "Description"]}
          rows={[
            ["id", "Unique. Also the URL segment."],
            ["parent", "Default scene this one opens from. Omit for the root. A scene can also be linked from other scenes; the breadcrumb follows the route taken."],
            ["title", "Shown in the breadcrumb."],
            ["image", <>Image path in <Code>public/</Code>. WebP, about 4000 px wide.</>],
            ["size", <><Code>[width, height]</Code> in px, so the map lays out before the image loads.</>],
            ["fit", <><Code>cover</Code> (default) fills the screen; <Code>contain</Code> shows it all (floor plans).</>],
            ["hotspotStyle", <><Code>fill</Code> coloured plots · <Code>outline</Code> zones · <Code>hidden</Code> until hover · <Code>invisible</Code> never drawn, no ring or label, still clickable.</>],
            ["focus", <>[x, y] in image percent: where the scene opens (e.g. a tall tower&apos;s upper floors). Default: the centre.</>],
            ["flip", <>true: the image and video are shown mirrored left-right (hotspots are given as shown).</>],
            ["hotspotColor", <>Colour of <Code>outline</Code> zones (e.g. <Code>#DB324D</Code>): a soft wash over each shape with a faint edge, deeper on hover. Default: white outlines.</>],
            ["colorBy", "Category id used for colours and the legend; filtering another coloured category (or the legend switch) recolours by it."],
            ["filters", "Which categories / ranges to filter by, and whether to show search."],
            ["views", <>Other images of the same view (Day / Night), same geometry: a switch at the bottom.</>],
            ["floor", "Floor number: floors that open from the same building get a floor picker."],
            ["hotspotBlink", <><Code>true</Code>: the shapes fade in and out together to draw the eye, steady while hovered or selected (off under reduced motion).</>],
            ["hotspotOpacity", <><Code>{"{ rest, lit }"}</Code> (0–1): fill strength of <Code>fill</Code> shapes (or tinted <Code>outline</Code> zones) at rest and when hovered, e.g. light floor bands on a render.</>],
            ["palette", <>This scene&apos;s own category colours (<Code>{"{ status: { available: \"#84cc16\" } }"}</Code>): shapes, legend, filters and cards use them.</>],
            ["details", <>A villa&apos;s page (Al Metlaa style): a bar with the plot and <em>View details</em> opens Overview (photo, status, stat tiles, specifications, location), Floor plan (<Code>plan</Code>, <Code>planScene</Code>), Cutsheet (PDF), Explore VR (<Code>tour</Code>), Interior and Gallery from a side menu. As a unit card&apos;s <Code>info.details</Code> (with <Code>kind: &quot;unit&quot;</Code> and <Code>onFloor</Code>) it is the unit&apos;s page, with Unit Layout / On the Floor.</>],
            ["hotspotRings", <><Code>true</Code>: a blinking marker in <Code>hotspotColor</Code> with the zone&apos;s name above it marks each zone&apos;s centre; the shape shows while the marker or the area is hovered (a city on a world map, plot areas on an aerial). With <Code>hotspotOpacity</Code> the zones stay washed in <Code>hotspotColor</Code>.</>],
            ["markerFilter", <><Code>false</Code>: no show/hide bar for the marker categories at the bottom (shown by default when the markers span two or more categories). <Code>true</Code>: shown for one category too.</>],
            ["films", "Films of the same place ({ id, label, video, poster, icon? \"drone\" | \"night\" | \"film\" }): a strip of preview cards at the bottom centre plays one over the scene, with a caption and pause button at the top; \"Interactive\" goes back."],
            ["showLabels", "Always show the hotspots' labels (buildings on a masterplan, rooms on a plan)."],
            ["labelStyle", "\"callout\": each label on a card above its shape, on a thin line down to its top, with what it opens (units, available). For towers on a skyline photo. Default \"tag\"."],
            ["video", "A looping MP4 behind the hotspots (a building façade). image is its poster, size the video's size. The scene fills the screen; its filters float over it."],
            ["audio", "A looping MP3 of ambient sound. A Sound button turns it on (off by default); the choice carries to the next scene."],
            ["angles", "[{ label, scene }]: the same place from other sides, shown as Change View links. List every side, this one included, on each."],
            ["orbit", "{ video, frames, tower }: a video of the camera circling the building (frame 0 = the scene's image). Drag sideways to turn it. Hotspots with a slot { floor, from, to } are drawn on the building in every frame, using the measured tower (an oval plan, or shape \"faces\" for a boxy one)."],
            ["explore", "Label of a card button that zooms onto the clicked unit (\"Explore Plan\" on a furnished floor plan), with Zoom Out (or Esc) and Enter VR at the bottom and the unit in the breadcrumb."],
          ]}
        />
      </Section>

      <Section id="hotspots">
        <p><b>Hotspots</b> are clickable polygons. <b>Markers</b> are pins with an optional icon.</p>
        <CodeBlock>{`"hotspots": [{
  "id": "A-002", "label": "Building 1",
  "points": [[14.55, 83.86], [15.47, 88.35], [20.1, 87.2], [19.3, 82.9]],
  "categories": { "status": "available" },
  "values": { "area": 900 },
  "link": "building-1",
  "info": {
    "title": "Building 1", "image": "/projects/x/b1.webp", "description": "…",
    "rows": [{ "label": "View", "value": "Park" }],
    "cta": { "label": "Brochure", "href": "https://…" }
  }
}],
"markers": [{
  "id": "school", "label": "School", "point": [40, 40],
  "icon": "/projects/x/school.png", "info": { "description": "…" }
}]`}</CodeBlock>
        <FieldTable
          head={["Field", "Description"]}
          rows={[
            ["id", "Unique within the scene. API content and live units match on it."],
            ["points / point", <><Code>[x, y]</Code> in percent of the image. Hotspots need at least 3 points.</>],
            ["label", "Tooltip and accessible name."],
            ["link", "Scene id to zoom into."],
            ["href", "Any URL (http opens in a new tab)."],
            ["style", <>Overrides the scene&apos;s <Code>hotspotStyle</Code> for this shape (e.g. an <Code>outline</Code> region around <Code>fill</Code> districts).</>],
            ["categories / values", "Data for colours, filters and the card."],
            ["info", <>Details card: <Code>title</Code>, <Code>subtitle</Code>, <Code>image</Code>, <Code>description</Code>, <Code>rows</Code>, <Code>cta</Code>; <Code>media</Code> (buttons such as Enter VR / Unit plan / 3D model: <Code>type</Code> is <Code>image</Code>, <Code>video</Code>, <Code>tour</Code>, <Code>pdf</Code> or <Code>model</Code>, a .glb 3D file; “Enter VR · Kitchen”-style labels become rooms of one tour, <Code>start: true</Code> picks the room it opens in, a tour&apos;s <Code>yaw</Code> the direction it faces and its <Code>links</Code> the doorways to walk through to other rooms); <Code>gallery</Code> and <Code>amenities</Code> add a full <b>View details</b> page.</>],
            ["color", <>Its own colour (<Code>#rrggbb</Code>), instead of its category&apos;s.</>],
            ["labelStyle (hotspots) / style (markers)", <>This one&apos;s label: <Code>none</Code>, <Code>tag</Code>, <Code>callout</Code> / <Code>label</Code>, <Code>badge</Code>, <Code>glyph</Code>, <Code>dot</Code>. Wins over the scene&apos;s / category&apos;s.</>],
            ["category (markers)", <>Id in <Code>markerCategories</Code>.</>],
          ]}
        />
        <Callout><b>Pixels → percent:</b> <Code>x = px / imageWidth × 100</Code>, <Code>y = py / imageHeight × 100</Code>.</Callout>
      </Section>

      <Section id="categories">
        <p>Defined once at the top of <Code>project.json</Code>, then used by any hotspot.</p>
        <CodeBlock>{`"categories": {
  "status": { "label": "Status", "options": [
    { "value": "available", "label": "Available", "color": "#16a34a" },
    { "value": "sold",      "label": "Sold",      "color": "#dc2626" } ] }
},
"values": {
  "price": { "label": "Price", "unit": "₹" }
}`}</CodeBlock>
        <Bullets>
          <li><b>Categories</b> → colour (through the scene&apos;s <Code>colorBy</Code>), legend and checkbox filters.</li>
          <li><b>Values</b> → rows in the card and range filters.</li>
        </Bullets>
        <Callout tone="warn">Plots without a defined category render <b>grey</b>. That is expected after a clean import.</Callout>
      </Section>

      <Section id="click">
        <Steps>
          <li>Has <Code>info</Code>, categories or values → opens the <b>details card</b> (its <b>Explore</b> button follows <Code>link</Code> / <Code>href</Code>).</li>
          <li>Otherwise has <Code>link</Code> → zooms in and opens that scene.</li>
          <li>Otherwise has <Code>href</Code> → opens the URL.</li>
          <li>Otherwise → zooms closer.</li>
        </Steps>
      </Section>
    </>
  );
}
