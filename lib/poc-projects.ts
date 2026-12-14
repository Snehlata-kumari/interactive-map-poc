/** Loads one POC's project.json (server side, per POC route). */
import { toProject } from "./project";
import type { Project } from "./schema";

const LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  "coral-bay": () => import("@/data/pocs/coral-bay/project.json"),
  "lumen-ridge": () => import("@/data/pocs/lumen-ridge/project.json"),
  "maserati-island": () => import("@/data/pocs/maserati-island/project.json"),
  uae: () => import("@/data/pocs/uae/project.json"),
  "verdes-by-haven": () => import("@/data/pocs/verdes-by-haven/project.json"),
};

export async function loadPocProject(slug: string): Promise<Project | null> {
  const load = LOADERS[slug];
  return load ? toProject((await load()).default) : null;
}
