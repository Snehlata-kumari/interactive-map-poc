"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CONTENT_SOURCE, UNITS_REFRESH_MS } from "@/lib/config";
import { LOCAL_PROJECT as LOCAL } from "@/lib/local-project";
import { checkProject, withUnitOptions } from "@/lib/project";
import type { Project, Unit } from "@/lib/schema";
import type { LiveUnits } from "@/lib/server/units-api";
import { Spinner } from "./ui/spinner";

interface ProjectContextValue {
  project: Project;
  units: Unit[];
  /** Live fields to hold back until the first answer, so a saved price or
   *  status never flashes up before the real one. */
  pending?: string[];
  /** URL prefix of this project's scenes ("" or "/poc/<slug>"). */
  base: string;
  /** Extra controls from the layout, shown top-right on every scene. */
  actions?: ReactNode;
}

const NO_UNITS: Unit[] = [];

const ProjectContext = createContext<ProjectContextValue | null>(null);

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject outside <ProjectProvider>");
  return ctx;
}

/** A scene path ("/masterplan") under the project's base URL. */
export const withBase = (base: string, path: string) => (base ? base + (path === "/" ? "" : path) : path);

/** Loads the project once — project.json ("local") or the BFF ("api", falling
 *  back to project.json) — and, in api mode, keeps live units fresh. A given
 *  `project` (a POC) is shown as is, under `base`. `live`: the project's own
 *  API (`dataSource`), asked now and every minute; until it has answered once
 *  its fields are held back, and if it can't, the saved data shows. */
export function ProjectProvider({ children, project: given, live, base = "", actions }: {
  children: ReactNode;
  project?: Project;
  live?: LiveUnits;
  base?: string;
  actions?: ReactNode;
}) {
  const [loaded, setProject] = useState<Project | null>(CONTENT_SOURCE === "local" ? LOCAL : null);
  const [units, setUnits] = useState<Unit[] | null>(null);
  const saved = given ?? loaded;
  const project = useMemo(() => saved && withUnitOptions(saved, units ?? []), [saved, units]);
  const liveUrl = live?.url ?? (!given && CONTENT_SOURCE === "api" ? "/api/units" : undefined);

  useEffect(() => {
    if (given || CONTENT_SOURCE !== "api") return;
    fetch("/api/project")
      .then((r) => (r.ok ? (r.json() as Promise<Project>) : Promise.reject(new Error(`BFF ${r.status}`))))
      .catch((error) => {
        console.warn("[content] BFF failed, showing data/project.json:", error);
        return LOCAL;
      })
      .then(setProject);
  }, [given]);

  useEffect(() => {
    if (!liveUrl) return;
    const loadUnits = () =>
      fetch(liveUrl)
        .then((r) => (r.ok ? (r.json() as Promise<Unit[]>) : Promise.reject(new Error(`units ${r.status}`))))
        .then(setUnits)
        .catch(() => setUnits((last) => last ?? [])); // keep the last units; none yet = the saved data
    loadUnits();
    const timer = setInterval(loadUnits, UNITS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [liveUrl]);

  useEffect(() => {
    if (!project || process.env.NODE_ENV === "production") return;
    const problems = checkProject(project);
    if (problems.length) console.warn(`[project.json] ${problems.length} problem(s):\n- ${problems.join("\n- ")}`);
  }, [project]);

  const brand = project?.theme?.brand;
  useEffect(() => {
    if (!brand) return;
    const root = document.documentElement.style;
    root.setProperty("--color-brand", brand);
    return () => void root.removeProperty("--color-brand");
  }, [brand]);

  if (!project) return <Spinner />;
  return <ProjectContext.Provider value={{ project, units: units ?? NO_UNITS, pending: units ? undefined : live?.fields, base, actions }}>{children}</ProjectContext.Provider>;
}
