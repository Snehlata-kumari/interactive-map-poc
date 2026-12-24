"use client";

/**
 * One scene: its image on the pan/zoom stage, hotspots (+ live units),
 * markers, filters, legend and the details card. Click: card when there are
 * details → else zoom into `link` → else open `href` → else zoom closer.
 * The card can open media (VR, plans) and a full details page.
 */
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { EMPTY_FILTERS, matches, type FilterState } from "@/lib/filters";
import { centroid, chainFromPath, chainPath, floorsOf, formatValue, getScene, hotspotColor, linkPath, sharedPage, sideChain, unitPage, withUnitDetails, withUnits, withPalette } from "@/lib/project";
import { iconSrc } from "@/contract/icons.ts";
import type { Hotspot, Marker, Point, Scene, VillaDetails } from "@/lib/schema";
import { HotspotLayer } from "../map/hotspot-layer";
import { MapStage, type StageApi } from "../map/map-stage";
import { MediaViewer } from "../media/media-viewer";
import { useProject, withBase } from "../project-provider";
import { PLACEMENT_AVAILABLE, usePlacement } from "../svg-placement/store";
import { DetailsSheet, type SimilarUnit } from "./details-sheet";
import { VillaBar } from "../villa/villa-bar";
import { VillaDetailsPage } from "../villa/villa-details";
import { FilterShell } from "./filter-shell";
import { cardChips, cardRows, InfoCard, type CardContent } from "./info-card";
import { RouteInfo, type RouteChoice } from "./route-info";
import { SceneOverlays } from "./scene-overlays";
import { TopBar } from "./top-bar";
import { OrbitControls } from "./orbit-controls";
import { FilmStrip, FilmView } from "./scene-films";
import { OrbitLayer, type Turner } from "./orbit-layer";
import { placeOnOrbit } from "@/lib/orbit-hotspots";
import { TourView } from "./tour-view";
import { UnitExplore } from "./unit-explore";
import { useUi } from "./use-ui";

type Target = { link?: string; href?: string; at: Point; from?: string };

// The SVG placement tool loads only while its switch is on.
const PlacementOverlay = dynamic(() => import("../svg-placement/svg-placement").then((m) => m.PlacementOverlay), { ssr: false });
const PlacementPanel = dynamic(() => import("../svg-placement/svg-placement").then((m) => m.PlacementPanel), { ssr: false });

/** `chain` = root → … → this scene, as the URL walked it. */
export function SceneView({ chain }: { chain: Scene[] }) {
  const scene = chain.at(-1)!;
  const { project: loaded, units, pending, base, actions } = useProject();
  // The scene's own category colours (scene.palette), if any.
  const project = useMemo(() => withPalette(loaded, scene.palette), [loaded, scene.palette]);
  const ui = useUi(project.ui);
  const router = useRouter();
  /** `?unit=`: the unit a shared page (scene.details) was opened from. */
  const unitId = useSearchParams().get("unit");
  const stage = useRef<StageApi | null>(null);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [media, setMedia] = useState<number | null>(null);
  /** Where the visitor said routes start, and the way they picked (car, foot). */
  const [origin, setOrigin] = useState<string | null>(null);
  const [way, setWay] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  /** The open villa / unit page: scene.details, or a unit card's info.details. */
  const [page, setPage] = useState<VillaDetails | null>(null);
  const closePage = useCallback(() => setPage(null), []);
  /** "Explore Plan": zoomed into the selected unit. */
  const [exploring, setExploring] = useState(false);
  const [view, setView] = useState(scene.views?.[0]?.id ?? "");
  /** The category the shapes are coloured by: the scene's, or the one the visitor last filtered or picked in the legend. */
  const [colorBy, setColorBy] = useState(scene.colorBy);
  const placing = usePlacement().enabled && PLACEMENT_AVAILABLE;
  /** Orbit scenes: the frame on screen, and how the turn buttons move it. */
  const [turn, setTurn] = useState(0);
  /** The film playing over the scene (scene.films), if any. */
  const [filmId, setFilmId] = useState<string | null>(null);
  const film = scene.films?.find((f) => f.id === filmId);
  const turner = useRef<Turner | null>(null);

  const hotspots = useMemo(() => withUnits(scene.hotspots ?? [], units, scene.id, pending), [scene, units, pending]);
  // As drawn: in an orbit scene, the units facing the camera, where that frame shows them.
  const placed = useMemo(() => (scene.orbit ? placeOnOrbit(scene.orbit, hotspots, turn) : hotspots), [scene.orbit, hotspots, turn]);
  const markers = scene.markers ?? [];
  const drawn = useMemo(
    () => placed.map((h) => ({ ...h, color: hotspotColor(project, h, colorBy), own: !!h.color, dimmed: !matches(h, filters) })),
    [placed, project, colorBy, filters],
  );
  const shown = hotspots.filter((h) => matches(h, filters)).length;
  const colorable = (scene.filters?.categories ?? []).filter((c) => project.categories?.[c]?.options.some((o) => o.color));
  const filter = (next: FilterState) => {
    const changed = colorable.find((c) => String(next.categories[c] ?? []) !== String(filters.categories[c] ?? []));
    if (changed && scene.colorBy) setColorBy(changed);
    setFilters(next);
  };
  // The page of the unit it was opened from: that unit is an outline further up the path.
  const pageScene = chain.findLastIndex((s) => s.details);
  const opener = unitId && pageScene > 0
    ? chain.slice(0, pageScene).flatMap((s) => withUnits((s.hotspots ?? []).filter((h) => h.id === unitId && h.link === chain[pageScene].id), units, s.id, pending))[0]
    : undefined;
  const sceneDetails = scene.details && (opener ? sharedPage(project, scene.details, opener) : scene.details);
  /** Paths through a shared page keep saying whose page it is. */
  const unitQuery = useCallback((to: Scene[], from?: string) => {
    const unit = to.at(-1)?.details && from ? from : unitId;
    return unit && to.some((s) => s.details) ? `?unit=${encodeURIComponent(unit)}` : "";
  }, [unitId]);
  const image = scene.views?.find((v) => v.id === view)?.image ?? scene.image;

  // Floor picker: on a floor, its siblings; on a building, its floors.
  const floorBase = scene.floor !== undefined ? chain.at(-2) : scene;
  const baseAt = floorBase ? chain.indexOf(floorBase) : -1;
  const floors = floorBase
    ? floorsOf(project, floorBase).map((f) => ({ id: f.id, floor: f.floor!, href: withBase(base, chainPath(project, [...chain.slice(0, baseAt + 1), f])) }))
    : [];

  // "Change View": the same place from its sibling scenes.
  const angles = (scene.angles ?? []).flatMap((a) => {
    const to = getScene(project, a.scene);
    return to ? [{ label: a.label, current: to.id === scene.id, href: withBase(base, chainPath(project, sideChain(chain, to))) }] : [];
  });

  /** Zoom toward the target, then navigate (or just zoom closer). */
  const follow = useCallback(
    async ({ link, href, at, from }: Target) => {
      if (link) {
        await stage.current?.zoomTo(at, 3);
        const path = linkPath(project, chain, link);
        router.push(withBase(base, path) + unitQuery(chainFromPath(project, path.split("/").filter(Boolean)) ?? [], from));
      } else if (href) {
        if (/^https?:/.test(href)) window.open(href, "_blank", "noopener");
        else router.push(href);
      } else void stage.current?.zoomTo(at, Math.max(2.5, (stage.current?.view.scale ?? 1) * 1.6));
    },
    [project, chain, router, base, unitQuery],
  );

  const find = (id: string): (Hotspot | Marker) | undefined =>
    placed.find((h) => h.id === id) ?? hotspots.find((h) => h.id === id) ?? markers.find((m) => m.id === id);
  const at = (x: Hotspot | Marker): Point => ("points" in x ? centroid(x.points) : x.point);
  const select = (id: string | null) => {
    setSelected(id);
    setMedia(null);
    setExploring(false);
  };

  /** Routes to a place, if the project shows them. */
  const routesTo = (id: string) => (project.routes?.visible === false ? [] : (scene.routes ?? []).filter((r) => r.to === id && find(r.from)));

  const activate = (id: string) => {
    const x = find(id);
    if (!x) return;
    if (routesTo(id).length) return select(id === selected ? null : id);
    const hasData = "points" in x && (Object.keys(x.categories ?? {}).length || Object.keys(x.values ?? {}).length);
    // With the card hidden (project.ui), a click goes straight to what the shape opens.
    if (ui.detailPanel.visible && (x.info || (hasData && !x.link))) select(id);
    else void follow({ link: x.link, href: "href" in x ? x.href : undefined, at: at(x), from: "points" in x ? x.id : undefined });
  };

  const closeCard = useCallback(() => setSelected(null), []);
  const zoomOut = useCallback(() => {
    stage.current?.reset();
    setExploring(false);
  }, []);
  const closeMedia = useCallback(() => setMedia(null), []);
  const toFloor = useCallback(() => { setMedia(null); zoomOut(); }, [zoomOut]);
  const closeDetails = useCallback(() => setDetails(false), []);
  const picked = selected ? find(selected) : undefined;
  /** A marker's icon and colour (its own or its category's), for its card's header. */
  const markerLook = (m: NonNullable<ReturnType<typeof find>>) => {
    if ("points" in m) return {};
    const cat = m.category ? project.markerCategories?.[m.category] : undefined;
    const icon = m.icon ?? cat?.icon;
    return icon ? { icon: iconSrc(icon), color: m.color ?? cat?.color } : {};
  };
  const card: CardContent | null = picked
    ? {
        title: "label" in picked && picked.label ? picked.label : picked.id,
        info: picked.info,
        categories: "categories" in picked ? picked.categories : undefined,
        values: "values" in picked ? picked.values : undefined,
        action: picked.link ? "Explore" : "href" in picked && picked.href ? "Open" : "points" in picked ? scene.explore : undefined,
        ...markerLook(picked),
      }
    : null;
  const routes = picked ? routesTo(picked.id) : [];
  const from = routes.some((r) => r.from === origin) ? origin : routes[0]?.from;
  const ways = routes.filter((r) => r.from === from);
  const route = ways.find((r) => r.id === way) ?? ways[0];
  const routeChoice: RouteChoice | undefined = route && {
    route, ways, onOrigin: setOrigin, onWay: setWay,
    origins: [...new Set(routes.map((r) => r.from))].map((id) => ({ id, label: find(id)?.label ?? id })),
  };
  const unit = card ? card.info?.title ?? card.title : "";
  const tours = (picked?.info?.media ?? []).map((m, i) => ({ ...m, i })).filter((m) => m.type === "tour");
  const tourAt = (tours.find((m) => m.start) ?? tours[0])?.i ?? -1; // "Enter VR" in Explore Plan
  const hasDetails = !!(picked?.info?.details || picked?.info?.gallery?.length || picked?.info?.amenities?.length);
  const followPicked = () => {
    if (!picked) return;
    if (!picked.link && "points" in picked && !picked.href) {
      // "Explore Plan": the shape fills most of the screen; Zoom Out (or Esc) returns.
      const xs = picked.points.map((p) => p[0]), ys = picked.points.map((p) => p[1]);
      const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1);
      setExploring(true);
      void stage.current?.zoomTo(at(picked), Math.min(8, Math.max(1.5, 80 / span)));
    } else void follow({ link: picked.link, href: "href" in picked ? picked.href : undefined, at: at(picked), from: "points" in picked ? picked.id : undefined });
  };

  /** Other units of the same kind (the scene's first filter category, else
   *  its colour category) for the details page. */
  const kind = scene.filters?.categories?.[0] ?? scene.colorBy;
  const similar: SimilarUnit[] = picked && "points" in picked
    ? hotspots
        .filter((h) => h.id !== picked.id && (!kind || h.categories?.[kind] === picked.categories?.[kind]))
        .slice(0, 4)
        .map((h) => ({
          id: h.id,
          title: h.label ?? h.id,
          image: h.info?.image ?? h.info?.gallery?.[0],
          line: Object.entries(h.values ?? {})
            .flatMap(([k, v]) => {
              const f = project.values?.[k];
              return f ? [f.unit || f.prefix ? formatValue(v, f) : `${v} ${f.label.toLowerCase()}`] : [];
            })
            .join(" · "),
        }))
    : [];

  return (
    <main className="flex h-dvh overflow-hidden">
      <h1 className="sr-only">{project.name} — {scene.title}</h1>
      <FilterShell project={project} scene={scene} hotspots={hotspots} value={filters} onChange={filter} shown={shown} actions={actions} colorBy={colorBy} selected={selected} onHover={setHovered} onPick={activate}>
        <MapStage
          apiRef={stage}
          image={image}
          video={scene.video}
          alt={scene.title}
          size={scene.size}
          fit={scene.fit}
          focus={scene.focus}
          flip={scene.flip}
          chrome={
            <SceneOverlays
              project={project} scene={scene} hotspots={drawn} hovered={hovered} selected={selected}
              colorBy={colorBy} colorChoices={scene.colorBy ? colorable : []} onColorBy={setColorBy}
              floors={floors} angles={angles} view={view} onView={setView} onActivate={activate} onHover={setHovered}
              route={route && picked && !film ? { route, from: at(find(route.from)!), to: at(picked) } : undefined}
            />
          }
        >
          {scene.orbit && <OrbitLayer orbit={scene.orbit} poster={image} stage={stage} onFrame={setTurn} turner={turner} hold={!!selected} />}
          {shown > 0 && <HotspotLayer hotspots={drawn} style={scene.hotspotStyle} tint={scene.hotspotColor} reveal={scene.hotspotRings} opacity={scene.hotspotOpacity} blink={scene.hotspotBlink} activeId={hovered} selectedId={selected} onActivate={activate} onHover={setHovered} />}
          {placing && <PlacementOverlay sceneId={scene.id} />}
        </MapStage>
        {film && <FilmView film={film} />}
        {scene.films?.length && !placing ? <FilmStrip films={scene.films} image={image} value={film ? film.id : null} onChange={setFilmId} /> : null}
        {scene.orbit && !placing && !film && <OrbitControls frames={scene.orbit.frames} frame={turn} turner={turner} />}
        <TopBar project={project} chain={chain} query={unitQuery} steps={exploring && unit ? [{ label: unit }] : []} trail={ui.breadcrumb.visible} onScene={zoomOut} onUp={zoomOut} />
        {placing && <PlacementPanel sceneId={scene.id} />}
        {card && exploring && !placing && (
          <UnitExplore
            title={card.info?.title ?? card.title} subtitle={card.info?.subtitle} chips={cardChips(project, card)}
            rows={cardRows(project, card)} side={ui.detailPanel.position} onZoomOut={zoomOut} onVr={tourAt >= 0 ? () => setMedia(tourAt) : undefined}
          />
        )}
        {sceneDetails && !card && !placing && <VillaBar details={sceneDetails} onOpen={() => setPage(sceneDetails)} />}
        {card && ui.detailPanel.visible && !exploring && !placing && !details && !film && (
          <InfoCard
            route={routeChoice && <RouteInfo choice={routeChoice} settings={project.routes} />}
            project={project} content={card} layout={ui.detailPanel} onClose={closeCard} onAction={followPicked}
            onMedia={setMedia} onDetails={hasDetails ? () => (picked?.info?.details ? setPage(("points" in picked && unitPage(project, picked)) || picked.info.details) : setDetails(true)) : undefined}
          />
        )}
      </FilterShell>
      {page && (
        <VillaDetailsPage
          project={project} details={withUnitDetails(project, page, units, pending?.fields)} onClose={closePage}
          onPlanScene={page.planScene ? () => { setPage(null); void follow({ link: page.planScene, at: [50, 50] }); } : undefined}
        />
      )}
      {card && details && <DetailsSheet project={project} content={card} similar={similar} onSelect={select} onClose={closeDetails} />}
      {media !== null && card && picked?.info?.media && (picked.info.media[media]?.type === "tour" ? (
        <TourView
          project={project} chain={chain} items={picked.info.media} start={media} unit={unit} subtitle={card.info?.subtitle}
          facts={cardRows(project, card).slice(0, 4)} onClose={closeMedia} onFloor={toFloor}
        />
      ) : (
        <MediaViewer items={picked.info.media} start={media} title={unit} onClose={closeMedia} />
      ))}
    </main>
  );
}
