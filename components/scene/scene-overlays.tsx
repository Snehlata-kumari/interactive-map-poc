"use client";

/**
 * Everything drawn unscaled over a scene's map (MapStage `chrome`): pins,
 * building labels, tooltip, the bottom bar (Day/Night, legend, marker
 * groups), the floor picker and the bottom-end toolbar (sound, project tools,
 * zoom).
 */
import { useState } from "react";
import { centroid } from "@/lib/project";
import type { Marker, Project, Scene } from "@/lib/schema";
import type { DrawnHotspot } from "../map/hotspot-layer";
import { HotspotLabels, MarkerLayer, Tooltip } from "../map/marker-layer";
import { ZoomControls } from "../map/zoom-controls";
import { Legend } from "./filter-panel";
import { ProjectTools } from "./project-tools";
import { AngleSwitch, FloorPicker, MarkerBar, ViewSwitch } from "./scene-controls";
import { SceneSound } from "./scene-sound";

export function SceneOverlays({ project, scene, hotspots, hovered, selected, colorBy, colorChoices, onColorBy, floors, angles, view, onView, onActivate }: {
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
}) {
  const [hidden, setHidden] = useState<string[]>([]);
  const markers: Marker[] = scene.markers ?? [];
  const categories = project.markerCategories ?? {};
  const visible = markers.filter((m) => !m.category || !hidden.includes(m.category));
  const tip = hovered ? hotspots.find((h) => h.id === hovered) : undefined;
  const labels = scene.showLabels
    ? hotspots.filter((h) => !h.dimmed && h.id !== hovered).map((h) => ({ id: h.id, text: h.label ?? h.id, at: centroid(h.points) }))
    : [];

  return (
    <>
      <HotspotLabels labels={labels} />
      <MarkerLayer markers={visible} categories={categories} selectedId={selected} onActivate={onActivate} />
      {tip && <Tooltip text={tip.label ?? tip.id} sub={summary(project, tip.link) ?? floorOf(project, tip)} at={centroid(tip.points)} />}
      {floors.length > 1 && (
        <div className="absolute start-4 top-1/2 -translate-y-1/2 transition-[inset-inline-start] md:group-data-[filters=open]/shell:start-72">
          <FloorPicker floors={floors} current={scene.floor !== undefined ? scene.id : undefined} />
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-16">
        {angles.length > 1 && <AngleSwitch angles={angles} />}
        {scene.views && scene.views.length > 1 && <ViewSwitch views={scene.views} value={view} onChange={onView} />}
        {colorBy && (
          // The sidebar's checkboxes already show these colours on desktop; phones keep the key (their filters fold away).
          <div className={scene.filters?.categories?.includes(colorBy) ? "md:hidden" : undefined}>
            <Legend project={project} categoryId={colorBy} hotspots={hotspots} choices={colorChoices} onPick={onColorBy} />
          </div>
        )}
        <MarkerBar markers={markers} categories={categories} hidden={hidden} onChange={setHidden} />
      </div>
      <div className="absolute end-4 bottom-4 flex flex-col gap-2">
        {scene.audio && <SceneSound src={scene.audio} />}
        <ProjectTools project={project} />
        <ZoomControls />
      </div>
    </>
  );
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
