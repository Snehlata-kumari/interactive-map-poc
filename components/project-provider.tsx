"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CONTENT_SOURCE, UNITS_REFRESH_MS } from "@/lib/config";
import { LOCAL_PROJECT as LOCAL } from "@/lib/local-project";
import { checkProject } from "@/lib/project";
import type { Project, Unit } from "@/lib/schema";
import { Spinner } from "./ui/spinner";

interface ProjectContextValue {
  project: Project;
  units: Unit[];
  /** URL prefix of this project's scenes ("" or "/poc/<slug>"). */
  base: string;
  /** Extra controls from the layout, shown top-right on every scene. */
  actions?: ReactNode;
}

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
 *  `project` (a POC) is shown as is, under `base`. */
export function ProjectProvider({ children, project: given, base = "", actions }: {
  children: ReactNode;
  project?: Project;
  base?: string;
  actions?: ReactNode;
}) {
  const [loaded, setProject] = useState<Project | null>(CONTENT_SOURCE === "local" ? LOCAL : null);
  const [units, setUnits] = useState<Unit[]>([]);
  const project = given ?? loaded;

  useEffect(() => {
    if (given || CONTENT_SOURCE !== "api") return;
    fetch("/api/project")
      .then((r) => (r.ok ? (r.json() as Promise<Project>) : Promise.reject(new Error(`BFF ${r.status}`))))
      .catch((error) => {
        console.warn("[content] BFF failed, showing data/project.json:", error);
        return LOCAL;
      })
      .then(setProject);
    const loadUnits = () =>
      fetch("/api/units")
        .then((r) => (r.ok ? r.json() : []))
        .then(setUnits)
        .catch(() => {}); // keep the last units
    loadUnits();
    const timer = setInterval(loadUnits, UNITS_REFRESH_MS);
    return () => clearInterval(timer);
  }, [given]);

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
  return <ProjectContext.Provider value={{ project, units, base, actions }}>{children}</ProjectContext.Provider>;
}
