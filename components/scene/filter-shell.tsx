"use client";

import { useState, type ReactNode } from "react";
import { matches, type FilterState } from "@/lib/filters";
import type { Hotspot, Project, Scene } from "@/lib/schema";
import { Button, IconButton, PANEL, cx } from "../ui";
import { ChevronIcon, CloseIcon, FilterIcon } from "../ui/icons";
import { FilterPanel } from "./filter-panel";
import { UnitList } from "./unit-list";
import { useUi } from "./use-ui";

/** The map area with the scene's filters: a sidebar on desktop (a card
 *  floating over the stage on video scenes, which stay full screen, as on
 *  ICTReD's façades), a "Filters" button + bottom sheet on phones. `actions`
 *  (from the layout, e.g. the POC switcher) sit top-end next to that button.
 *  project.ui sets its side, width, and whether it starts closed, and can add
 *  the units as a list: a second tab, showing what the filters leave. */
export function FilterShell({ project, scene, hotspots, value, onChange, shown, actions, colorBy, selected, onHover, onPick, children }: {
  project: Project;
  scene: Scene;
  hotspots: Hotspot[];
  value: FilterState;
  onChange: (next: FilterState) => void;
  shown: number;
  actions?: ReactNode;
  /** For the list: the category whose colours the map shows, the open unit, and what a row does. */
  colorBy?: string;
  selected: string | null;
  onHover: (id: string | null) => void;
  onPick: (id: string) => void;
  children: ReactNode;
}) {
  const ui = useUi(project.ui);
  const [open, setOpen] = useState(!ui.phone.filter.collapsed);
  const [collapsed, setCollapsed] = useState(ui.desktop.filter.collapsed);
  const right = ui.desktop.filter.position === "right";
  const width = ui.desktop.filter.width;
  const floating = !!scene.video;
  const hasFilters = ui.filter.visible && !!(scene.filters?.categories?.length || scene.filters?.ranges?.length || (scene.filters?.search && ui.search.visible));
  const hasList = ui.unitList.visible && hotspots.some((h) => h.values && Object.keys(h.values).length);
  const [tab, setTab] = useState<"filters" | "units">("filters");
  const listing = hasList && (tab === "units" || !hasFilters);
  const hasPanel = hasFilters || hasList;
  const title = hasFilters ? "Filters" : "Units";
  const pick = (id: string) => {
    setOpen(false); // on a phone the sheet makes way for the card
    onPick(id);
  };
  const panel = (
    <>
      {hasFilters && hasList && (
        <div role="tablist" aria-label="Filters or units" className="mx-4 mt-4 flex rounded-control bg-surface-muted p-0.5 text-sm">
          {(["filters", "units"] as const).map((t) => (
            <button
              key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={cx("h-8 flex-1 rounded-control font-medium", tab === t ? "bg-surface shadow-sm" : "text-ink-muted hover:text-ink")}
            >
              {t === "filters" ? "Filters" : `Units (${shown})`}
            </button>
          ))}
        </div>
      )}
      {listing
        ? <UnitList project={project} hotspots={hotspots.filter((h) => matches(h, value))} colorBy={colorBy} selected={selected} onHover={onHover} onPick={pick} />
        : <FilterPanel project={project} scene={scene} hotspots={hotspots} value={value} onChange={onChange} shown={shown} search={ui.search.visible} />}
    </>
  );

  return (
    <>
      {hasPanel && !floating && !collapsed && (
        <aside style={{ width }} className={cx("hidden w-80 shrink-0 overflow-y-auto", right ? "order-last border-s" : "border-e", "border-line bg-surface pt-16 md:block")} aria-label={title}>
          {panel}
        </aside>
      )}
      <div className="group/shell relative min-w-0 flex-1" data-filters={hasPanel && floating && !collapsed ? "open" : undefined}>
        {children}
        {hasPanel && floating && (
          <aside aria-label={title} style={{ width }} className={cx(PANEL, "absolute", right ? "end-16" : "start-4", "top-18 z-10 hidden w-64 overflow-hidden md:block")}>
            <button
              type="button"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-10 w-full items-center justify-between px-4 text-xs font-semibold tracking-wide uppercase hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2"><FilterIcon /> {title}</span>
              <span className={cx("transition-transform", collapsed ? "rotate-90" : "-rotate-90")} aria-hidden><ChevronIcon /></span>
            </button>
            {!collapsed && <div className="max-h-[calc(100dvh-11rem)] overflow-y-auto border-t border-line">{panel}</div>}
          </aside>
        )}
        <div className="absolute end-4 top-4 z-10 flex gap-2">
          {hasPanel && (
            <Button className="md:hidden" onClick={() => setOpen(true)}>
              <FilterIcon /> {title}
            </Button>
          )}
          {/* A docked sidebar that starts closed needs a way to open it on desktop. */}
          {hasPanel && !floating && ui.desktop.filter.collapsed && (
            <Button className="max-md:hidden" aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
              <FilterIcon /> {title}
            </Button>
          )}
          {actions}
        </div>
        {open && (
          <div role="dialog" aria-label={title} className={cx(PANEL, "absolute inset-x-2 bottom-2 z-30 max-h-[75dvh] overflow-y-auto md:hidden")}>
            <div className="flex justify-end p-2 pb-0">
              <IconButton label="Close filters" variant="ghost" onClick={() => setOpen(false)}><CloseIcon /></IconButton>
            </div>
            {panel}
          </div>
        )}
      </div>
    </>
  );
}
