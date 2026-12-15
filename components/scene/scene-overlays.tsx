"use client";

/**
 * Everything drawn unscaled over a scene's map (MapStage `chrome`): pins,
 * building labels, tooltip, the bottom bar (Day/Night, legend, marker
 * groups) and the bottom-end column: floor picker above the toolbar (sound,
 * project tools, zoom).
 */
import { useState } from "react";
import { centroid } from "@/lib/project";
import type { Marker, Point, Project, Scene } from "@/lib/schema";
import type { DrawnHotspot } from "../map/hotspot-layer";
import { HotspotLabels, MarkerLayer, Tooltip } from "../map/marker-layer";
import { ZoomControls } from "../map/zoom-controls";
import { cx } from "../ui";
import { ZoneRings } from "../map/zone-rings";
import { HotspotCallouts } from "../map/hotspot-callouts";
import { Legend } from "./filter-panel";
import { ProjectTools } from "./project-tools";
import { AngleSwitch, FloorPicker, MarkerBar, ViewSwitch } from "./scene-controls";
import { SceneSound } from "./scene-sound";

export function SceneOverlays({ project, scene, hotspots, hovered, selected, colorBy, colorChoices, onColorBy, floors, angles, view, onView, onActivate, onHover }: {
  project: Project;
  scene: Scene;
  hotspots: DrawnHotspot[];
  /** The category shapes are coloured by; the legend can switch between `colorChoices`. */
  colorBy?: string;
  colorChoices: string[];
  onColorBy: (id: string) => void;
  hovered: string | null;
  selected: string | null;
  floors: { id: string; floor: number; href: string }[];
  angles: { label: string; href: string; current: boolean }[];
  view: string;
  onView: (id: string) => void;
  onActivate: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const markers: Marker[] = scene.markers ?? [];
  const categories = project.markerCategories ?? {};
  const visible = markers.filter((m) => !m.category || !hidden.includes(m.category));
  // "invisible" areas (a photo you click into) get no ring, label or tooltip.
  const unseen = (h: { style?: string }) => (h.style ?? scene.hotspotStyle) === "invisible";
  const tip = hovered ? hotspots.find((h) => h.id === hovered && !unseen(h)) : undefined;
  // Over a ring the name is already shown: the tooltip only adds a summary (units).
  const tipSub = tip ? (summary(project, tip.link) ?? floorOf(project, tip)) : undefined;
  const rings = scene.hotspotRings ? hotspots.filter((h) => !h.dimmed && !unseen(h)).map((h) => ({ id: h.id, label: h.label ?? h.id, at: centroid(h.points) })) : [];
  // The zones' colour for their tags (white outlines would vanish on a white tag: brand instead).
  const ringColor = scene.hotspotColor && !/^#f{3}(f{3})?$/i.test(scene.hotspotColor) ? scene.hotspotColor : undefined;
  // Callouts: names up in the sky on a leader line from each shape's top, with its summary.
  const callouts = scene.showLabels && scene.labelStyle === "callout" && !rings.length
    ? hotspots.filter((h) => !h.dimmed && !unseen(h)).map((h) => {
      const sub = summary(project, h.link);
      return { id: h.id, text: [h.label ?? h.id, sub].filter(Boolean).join(" · "), at: roofOf(h.points) };
    })
    : [];
  // Rings carry their names, so no separate labels on top of them.
  const labels = scene.showLabels && !rings.length && !callouts.length
    ? hotspots.filter((h) => !h.dimmed && !unseen(h) && h.id !== hovered).map((h) => ({ id: h.id, text: h.label ?? h.id, at: centroid(h.points) }))
    : [];

  return (
    <>
      <HotspotLabels labels={labels} />
      <ZoneRings rings={rings} color={ringColor} activeId={hovered} onActivate={onActivate} onHover={onHover} />
      <HotspotCallouts callouts={callouts} color={ringColor} activeId={hovered} onActivate={onActivate} onHover={onHover} />
      <MarkerLayer markers={visible} categories={categories} selectedId={selected} onActivate={onActivate} />
      {tip && !callouts.length && (!rings.length || tipSub) && <Tooltip text={tip.label ?? tip.id} sub={tipSub} at={centroid(tip.points)} lift={rings.length ? 36 : 8} />}
      {/* Above the film strip (scene.films) when there is one. */}
      <div className={cx("pointer-events-none absolute inset-x-0 flex flex-col items-center gap-2 px-16", scene.films?.length ? "bottom-28" : "bottom-4")}>
        {angles.length > 1 && <AngleSwitch angles={angles} />}
        {scene.views && scene.views.length > 1 && <ViewSwitch views={scene.views} value={view} onChange={onView} />}
        {colorBy && (
          // The sidebar's checkboxes already show these colours on desktop; phones keep the key (their filters fold away).
          <div className={scene.filters?.categories?.includes(colorBy) ? "md:hidden" : undefined}>
            <Legend project={project} categoryId={colorBy} hotspots={hotspots} choices={colorChoices} onPick={onColorBy} />
          </div>
        )}
        {scene.markerFilter !== false && <MarkerBar markers={markers} categories={categories} hidden={hidden} onChange={setHidden} />}
      </div>
      {/* Bottom-end column: the floor picker sits above the toolbar and scrolls
          in whatever height is left under the top bar. */}
      <div className="pointer-events-none absolute end-4 top-20 bottom-4 flex flex-col items-end justify-end gap-2">
        <FloorPicker floors={floors} current={scene.floor !== undefined ? scene.id : undefined} />
        <div className="pointer-events-auto flex shrink-0 flex-col gap-2">
          {scene.audio && <SceneSound src={scene.audio} />}
          <ProjectTools project={project} />
          <ZoomControls />
        </div>
      </div>
    </>
  );
}

/** The top of a shape (its highest point, centred across the shape): where a callout's leader lands. */
function roofOf(points: Point[]): Point {
  const top = Math.min(...points.map((p) => p[1]));
  return [centroid(points)[0], top];
}

/** "Floor 12" for a unit with a `floor` value (named as the project's values call it). */
function floorOf(project: Project, h: DrawnHotspot): string | undefined {
  const floor = h.values?.floor;
  return floor === undefined ? undefined : `${project.values?.floor?.label ?? "Floor"} ${floor}`;
}

/** Units (hotspots with data and no onward link) in a scene, or in the
 *  scenes it opens (a building → its floors), up to two levels down. Façade
 *  units link to their floor, so the floors are counted, each once. */
function unitsIn(project: Project, id: string, depth = 0): DrawnHotspot["categories"][] {
  const hotspots = project.scenes.find((s) => s.id === id)?.hotspots ?? [];
  if (hotspots.some((h) => (h.categories || h.values) && !h.link)) return hotspots.map((h) => h.categories ?? {});
  const links = [...new Set(hotspots.flatMap((h) => (h.link ? [h.link] : [])))];
  return depth < 2 ? links.flatMap((l) => unitsIn(project, l, depth + 1)) : [];
}

/** "112 units · 64 available" for a hotspot that opens units (a floor, a building). */
function summary(project: Project, link?: string): string | undefined {
  const units = link ? unitsIn(project, link) : [];
  if (!units.length) return undefined;
  const available = units.filter((u) => u?.status === "available").length;
  return `${units.length} units${units.some((u) => u?.status) ? ` · ${available} available` : ""}`;
}
