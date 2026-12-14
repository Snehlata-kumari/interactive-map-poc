"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Media, Project, VillaDetails as Details } from "@/lib/schema";
import { MediaViewer } from "../media/media-viewer";
import { Button } from "../ui";
import { BackIcon, FileIcon, GalleryIcon, InfoIcon, PlanIcon, SofaIcon, TourIcon } from "../ui/icons";
import { UnitPlanView } from "./unit-plan";
import { UnitVrView } from "./unit-vr";
import { VillaNav, type VillaSection, type VillaView } from "./villa-nav";
import { VillaOverview } from "./villa-overview";
import { MosaicView, PdfView, PlanView } from "./villa-views";

/** A villa's or unit's full page (scene.details, or a unit card's
 *  info.details): Overview, Floor plan, Cutsheet, Explore VR, Interior and
 *  Gallery, switched from the side menu. A modal over the map; Esc or Back
 *  closes it. A unit's Floor plan switches between its layout and its place
 *  on the floor; its VR is in the page. */
export function VillaDetailsPage({ project, details, onClose, onPlanScene }: {
  project: Project;
  details: Details;
  onClose: () => void;
  /** Open the clickable plan scene (details.planScene). */
  onPlanScene?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<VillaView>("overview");
  const [viewer, setViewer] = useState<{ items: Media[]; start: number } | null>(null);
  const closeViewer = useCallback(() => setViewer(null), []);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollTo({ top: 0 });
  }, [view]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !viewer && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose, viewer]);

  const unit = details.kind === "unit";
  const sections = useMemo(() => {
    const s: VillaSection[] = [{ key: "overview", title: "Overview", hint: unit ? "Unit details, specifications and location" : "Plot details, specifications and location", Icon: InfoIcon, thumb: details.image }];
    if (details.plan) s.push({ key: "plan", title: "Floor Plan", hint: unit ? "The unit's layout and its place on the floor" : "Ground and first floor layout", Icon: PlanIcon, thumb: details.plan });
    if (details.cutsheet) s.push({ key: "cutsheet", title: "Cutsheet", hint: unit ? "The unit's detail sheet (PDF)" : "The plot's detail sheet (PDF)", Icon: FileIcon });
    if (details.tour?.length) s.push({ key: "vr", title: "Explore VR", hint: "Walk through the home in 360°", Icon: TourIcon, thumb: details.tour[0].src });
    s.push({ key: "interior", title: unit ? "Interior Images" : "Interior", hint: unit ? "Interior design and finishes" : "Inside the villa", Icon: unit ? SofaIcon : TourIcon, thumb: details.interior?.[0] });
    s.push({ key: "gallery", title: "Gallery", hint: "Renders and photos", Icon: GalleryIcon, thumb: details.gallery?.[0] });
    return s;
  }, [details, unit]);
  const photos = (list: string[] = [], start: number) =>
    setViewer({ items: list.map((src, i) => ({ type: "image", src, label: `${details.title} · ${i + 1}` })), start });
  const subtitle = details.subtitle ?? [];

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`${details.title} details`} tabIndex={-1} className="fixed inset-0 z-40 overflow-y-auto overscroll-contain bg-surface pb-28 outline-none [scrollbar-width:thin] sm:pe-[100px] sm:pb-8">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur">
        <Button variant="ghost" onClick={onClose}><BackIcon /> {unit ? "Back to floor plan" : "Back to villa"}</Button>
        <p className="min-w-0 flex-1 truncate text-sm text-ink-muted">{project.name} · {details.title}</p>
        {details.demo && <span className="rounded-full bg-warn/15 px-2.5 py-0.5 text-xs font-semibold text-warn">Sample data</span>}
      </header>

      {view === "overview" && (
        <VillaOverview
          project={project} details={details}
          onPlan={details.plan ? () => setView("plan") : undefined}
          onCutsheet={details.cutsheet ? () => setView("cutsheet") : undefined}
          onVr={details.tour?.length ? () => setView("vr") : undefined}
        />
      )}
      {view === "plan" && unit && details.plan && (
        <UnitPlanView details={details} onBack={onClose} onVr={details.tour?.length ? () => setView("vr") : undefined} />
      )}
      {view === "plan" && !unit && details.plan && (
        <PlanView src={details.plan} title={[details.title, subtitle[0]].filter(Boolean).join(" · ")} onOpen={() => photos([details.plan!], 0)} onScene={onPlanScene} />
      )}
      {view === "cutsheet" && details.cutsheet && <PdfView src={details.cutsheet} title={`${details.title} cutsheet`} />}
      {view === "vr" && details.tour && <UnitVrView tour={details.tour} plan={details.plan} eyebrow={subtitle.join(" · ")} />}
      {view === "interior" && <MosaicView label="Interior" title={unit ? "Interior Images" : "Inside the villa"} images={details.interior ?? []} onOpen={(i) => photos(details.interior, i)} />}
      {view === "gallery" && <MosaicView label="Gallery" title="Renders and photos" images={details.gallery ?? []} onOpen={(i) => photos(details.gallery, i)} />}

      <VillaNav title={details.title} subtitle={subtitle} sections={sections} view={view} onView={setView} />
      {viewer && <MediaViewer items={viewer.items} start={viewer.start} title={details.title} onClose={closeViewer} />}
    </div>
  );
}
