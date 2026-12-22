/** Loads one POC's project.json (server side, per POC route). */
import type { ContractProject } from "@/contract/schema.ts";
import { getPoc } from "./pocs";
import { toProject } from "./project";
import type { Project } from "./schema";

/** The file as stored, with what only the server may see (`dataSource`). */
export async function loadPocFile(slug: string): Promise<ContractProject | null> {
  const poc = getPoc(slug);
  if (!poc || poc.pages) return null;
  // One import for every registered POC: the bundler includes each
  // data/pocs/*/project.json, so a new POC needs no code here.
  const json: { default: unknown } = await import(`../data/pocs/${poc.slug}/project.json`);
  return json.default as ContractProject;
}

/** The project as the viewer reads it. */
export async function loadPocProject(slug: string): Promise<Project | null> {
  const file = await loadPocFile(slug);
  return file && toProject(file);
}
