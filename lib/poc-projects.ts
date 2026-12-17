/** Loads one POC's project.json (server side, per POC route). */
import { getPoc } from "./pocs";
import { toProject } from "./project";
import type { Project } from "./schema";

export async function loadPocProject(slug: string): Promise<Project | null> {
  const poc = getPoc(slug);
  if (!poc || poc.pages) return null;
  // One import for every registered POC: the bundler includes each
  // data/pocs/*/project.json, so a new POC needs no code here.
  const json: { default: unknown } = await import(`../data/pocs/${poc.slug}/project.json`);
  return toProject(json.default);
}
