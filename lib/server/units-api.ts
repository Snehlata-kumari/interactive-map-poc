import "server-only";
import { fetchItems } from "../../contract/units-fetch.ts";
import { readUnits, reportProblems, type LiveUnit, type UnitsReport } from "../../contract/units.ts";
import type { ContractProject, ContractUnitsSource } from "../../contract/schema.ts";
import { REFERENCE_TOKEN } from "./reference-api.ts";
import { cached } from "./upstream.ts";

/**
 * Calls the client's units API as the project's `dataSource.units` says and
 * converts the answer (contract/units.ts). One connector for every client: a
 * new API is new settings in project.json, not new code.
 *
 * The address and token come from the server's environment, per project:
 * UNITS_API_URL_<KEY> (wins over the file's `url`) and UNITS_API_TOKEN_<KEY>,
 * e.g. KEY = CORAL_BAY for coral-bay; the main project's have no suffix.
 *
 * REFERENCE_API_URL (this site's own address) connects every POC that has no
 * other address to the reference API (app/api/reference), over HTTP like any
 * client's.
 */
const CACHE_MS = 30_000;

export const envKey = (slug: string) => slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
const env = (name: string, slug: string) => process.env[slug ? `${name}_${envKey(slug)}` : name]?.trim() || undefined;

/** The reference API's address for a POC, when it is switched on. */
function referenceUrl(slug: string) {
  const base = env("REFERENCE_API_URL", "");
  return base && slug ? `${base.replace(/\/$/, "")}/api/reference/v1/projects/${slug}/units` : undefined;
}

/** The settings with the environment's URL in place, or undefined when the
 *  project has no API (or nobody has said yet where it is). */
export function unitsSource(p: ContractProject, slug: string): (ContractUnitsSource & { url: string }) | undefined {
  const source = p.dataSource?.units;
  const url = env("UNITS_API_URL", slug) ?? source?.url ?? referenceUrl(slug);
  return source && url ? { ...source, url } : undefined;
}

/** What the page tells the browser about a live project: where to ask, and
 *  which fields to hold back until the first answer. */
export interface LiveUnits {
  url: string;
  fields: string[];
  /** Outlines are linked by their own id too (`link: "id"`). */
  byId?: boolean;
}
export function liveUnits(p: ContractProject, slug: string, url: string): LiveUnits | undefined {
  const source = unitsSource(p, slug);
  return source && { url, fields: Object.keys(source.fields), ...(source.link === "id" && { byId: true }) };
}

function headersOf(source: ContractUnitsSource & { url: string }, slug: string): Record<string, string> {
  const { auth = "none", header = "X-API-Key" } = source;
  if (auth === "none") return {};
  const token = env("UNITS_API_TOKEN", slug) ?? (source.url === referenceUrl(slug) ? REFERENCE_TOKEN : undefined);
  if (!token) throw new Error(`units API: auth "${auth}" needs ${slug ? `UNITS_API_TOKEN_${envKey(slug)}` : "UNITS_API_TOKEN"} in the environment`);
  return auth === "bearer" ? { Authorization: `Bearer ${token}` } : { [header]: token };
}

export async function loadUnits(p: ContractProject, slug: string): Promise<{ units: LiveUnit[]; report: UnitsReport }> {
  const source = unitsSource(p, slug);
  if (!source) throw new Error(`units API: no address for "${slug || "the main project"}"`);
  return readUnits(p, source, await fetchItems(source, headersOf(source, slug)));
}

const loaders = new Map<string, () => Promise<{ value: LiveUnit[]; stale: boolean }>>();

/** A project's live units, cached; the last good ones while the API fails. */
export function getLiveUnits(p: ContractProject, slug: string) {
  let load = loaders.get(slug);
  if (!load) {
    let told = "";
    load = cached(CACHE_MS, async () => {
      const { units, report } = await loadUnits(p, slug);
      const problems = reportProblems(report).join("\n- ");
      if (problems && problems !== told) console.warn(`[units] ${slug || "main project"}:\n- ${problems}`);
      told = problems;
      return units;
    });
    loaders.set(slug, load);
  }
  return load();
}

/** The route's answer: the units, or 502 when there is nothing good to send. */
export async function unitsResponse(p: ContractProject, slug: string): Promise<Response> {
  try {
    const { value, stale } = await getLiveUnits(p, slug);
    return Response.json(value, { headers: { "Cache-Control": "no-store", "X-Content-Stale": String(stale) } });
  } catch (error) {
    console.error(`[units] ${slug || "main project"}:`, error);
    return Response.json([], { status: 502 });
  }
}
