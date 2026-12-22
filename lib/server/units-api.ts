import "server-only";
import { at, readUnits, reportProblems, type LiveUnit, type UnitsReport } from "../../contract/units.ts";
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
const TIMEOUT_MS = 15_000;
const CACHE_MS = 30_000;
/** More pages than this is a mistake in the settings, not a list. */
const MAX_PAGES = 200;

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

/** Every item of the list, page by page. An incomplete list is an error:
 *  units missing from it would look like units the client doesn't have. */
export async function fetchItems(source: ContractUnitsSource & { url: string }, headers: Record<string, string> = {}): Promise<unknown[]> {
  const { paging, list } = source;
  const first = new URL(source.url);
  const read = async (url: URL) => {
    // Never follow a redirect: it could carry an API-key header to another host.
    const res = await fetch(url, { headers: { Accept: "application/json", ...headers }, redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    // The path only: a query string may hold something private.
    if (!res.ok) throw new Error(`units API: ${url.origin}${url.pathname} answered ${res.status}`);
    const json: unknown = await res.json();
    const items = at(json, list);
    if (!Array.isArray(items)) throw new Error(`units API: no list at ${list ? `"${list}"` : "the top of the response"}`);
    return { json, items: items as unknown[] };
  };
  if (!paging) return (await read(first)).items;

  const all: unknown[] = [];
  const seen = new Set<string>();
  let url: URL | undefined = first;
  let page = paging.type === "page" ? (paging.start ?? 1) : 0;
  for (let n = 0; n < MAX_PAGES; n++) {
    if (paging.type !== "next") {
      url = new URL(first);
      url.searchParams.set(paging.param, String(paging.type === "page" ? page++ : all.length));
      if (paging.sizeParam && paging.size) url.searchParams.set(paging.sizeParam, String(paging.size));
    }
    const { json, items } = await read(url!);
    if (!items.length) return all;
    // The same page again: the API ignores the setting, so this never ends.
    const print = JSON.stringify(items);
    if (seen.has(print)) throw new Error("units API: sent the same page twice; check dataSource.units.paging");
    seen.add(print);
    all.push(...items);
    if (paging.type === "next") {
      const next = at(json, paging.path);
      if (typeof next !== "string" || !next) return all;
      const to: URL = new URL(next, url);
      if (to.origin !== first.origin) throw new Error(`units API: the next page is on another host (${to.origin})`);
      url = to;
    } else if (paging.size && items.length < paging.size) return all;
  }
  throw new Error(`units API: more than ${MAX_PAGES} pages; check dataSource.units.paging`);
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
