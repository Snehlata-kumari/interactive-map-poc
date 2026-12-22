"use client";

import { useState, type ReactNode } from "react";
import type { FilterState } from "@/lib/filters";
import type { Hotspot, Project, Scene } from "@/lib/schema";
import { Button, IconButton, PANEL, cx } from "../ui";
import { ChevronIcon, CloseIcon, FilterIcon } from "../ui/icons";
import { FilterPanel } from "./filter-panel";
import { useUi } from "./use-ui";

/** The map area with the scene's filters: a sidebar on desktop (a card
 *  floating over the stage on video scenes, which stay full screen, as on
 *  ICTReD's façades), a "Filters" button + bottom sheet on phones. `actions`
 *  (from the layout, e.g. the POC switcher) sit top-end next to that button.
 *  project.ui sets its side, width, and whether it starts closed. */
export function FilterShell({ project, scene, hotspots, value, onChange, shown, actions, children }: {
  project: Project;
  scene: Scene;
  hotspots: Hotspot[];
  value: FilterState;
  onChange: (next: FilterState) => void;
  shown: number;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const ui = useUi(project.ui);
  const [open, setOpen] = useState(!ui.phone.filter.collapsed);
  const [collapsed, setCollapsed] = useState(ui.desktop.filter.collapsed);
  const right = ui.desktop.filter.position === "right";
  const width = ui.desktop.filter.width;
  const floating = !!scene.video;
  const hasFilters = ui.filter.visible && !!(scene.filters?.categories?.length || scene.filters?.ranges?.length || (scene.filters?.search && ui.search.visible));
  const panel = <FilterPanel project={project} scene={scene} hotspots={hotspots} value={value} onChange={onChange} shown={shown} search={ui.search.visible} />;

  return (
    <>
      {hasFilters && !floating && !collapsed && (
        <aside style={{ width }} className={cx("hidden w-80 shrink-0 overflow-y-auto", right ? "order-last border-s" : "border-e", "border-line bg-surface pt-16 md:block")} aria-label="Filters">
          {panel}
        </aside>
      )}
      <div className="group/shell relative min-w-0 flex-1" data-filters={hasFilters && floating && !collapsed ? "open" : undefined}>
        {children}
        {hasFilters && floating && (
          <aside aria-label="Filters" style={{ width }} className={cx(PANEL, "absolute", right ? "end-16" : "start-4", "top-18 z-10 hidden w-64 overflow-hidden md:block")}>
            <button
              type="button"
              aria-expanded={!collapsed}
              onClick={() => setCollapsed((c) => !c)}
              className="flex h-10 w-full items-center justify-between px-4 text-xs font-semibold tracking-wide uppercase hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2"><FilterIcon /> Filters</span>
              <span className={cx("transition-transform", collapsed ? "rotate-90" : "-rotate-90")} aria-hidden><ChevronIcon /></span>
            </button>
            {!collapsed && <div className="max-h-[calc(100dvh-11rem)] overflow-y-auto border-t border-line">{panel}</div>}
          </aside>
        )}
        <div className="absolute end-4 top-4 z-10 flex gap-2">
          {hasFilters && (
            <Button className="md:hidden" onClick={() => setOpen(true)}>
              <FilterIcon /> Filters
            </Button>
          )}
          {/* A docked sidebar that starts closed needs a way to open it on desktop. */}
          {hasFilters && !floating && ui.desktop.filter.collapsed && (
            <Button className="max-md:hidden" aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
              <FilterIcon /> Filters
            </Button>
          )}
          {actions}
        </div>
        {open && (
          <div role="dialog" aria-label="Filters" className={cx(PANEL, "absolute inset-x-2 bottom-2 z-30 max-h-[75dvh] overflow-y-auto md:hidden")}>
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
