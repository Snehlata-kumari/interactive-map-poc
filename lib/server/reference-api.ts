/**
 * The reference Units API: a working example of the standard
 * (contract/units-api.ts) that serves the POCs' made-up units. Clients can
 * try it, and with REFERENCE_API_URL set the POCs run on it live. Data:
 * data/reference-api/<slug>.json, made by `npm run reference:build`; edit a
 * status or price there to see it change on the map.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PAGE_SIZE, type UnitsApiResponse } from "../../contract/units-api.ts";

/** Not a secret: it guards made-up data, so callers can practise sending one. */
export const REFERENCE_TOKEN = process.env.REFERENCE_API_TOKEN?.trim() || "reference-demo-token";

type Dataset = Omit<UnitsApiResponse, "page" | "pageSize" | "total">;
type Code = "bad_request" | "unauthorized" | "not_found" | "internal";

const fail = (status: number, code: Code, message: string) =>
  Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store", ...(status === 401 && { "WWW-Authenticate": "Bearer" }) } });

/** A whole number from the query, or undefined when it isn't a valid one. */
const whole = (text: string | null, otherwise: number, max = Number.MAX_SAFE_INTEGER) =>
  text === null ? otherwise : /^[1-9]\d{0,8}$/.test(text) && Number(text) <= max ? Number(text) : undefined;

export async function referenceUnits(request: Request, projectId: string): Promise<Response> {
  if (request.headers.get("authorization") !== `Bearer ${REFERENCE_TOKEN}`) return fail(401, "unauthorized", "Send the token as Authorization: Bearer <token>");
  const query = new URL(request.url).searchParams;
  const page = whole(query.get("page"), 1);
  const pageSize = whole(query.get("pageSize"), PAGE_SIZE.default, PAGE_SIZE.max);
  if (!page || !pageSize) return fail(400, "bad_request", `page starts at 1; pageSize is 1 to ${PAGE_SIZE.max}`);
  const missing = () => fail(404, "not_found", `No project "${projectId}"`);
  if (!/^[a-z0-9-]+$/.test(projectId)) return missing();
  let data: Dataset;
  try {
    data = JSON.parse(await readFile(path.join(process.cwd(), "data", "reference-api", `${projectId}.json`), "utf8")) as Dataset;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return missing();
    console.error(`[reference-api] ${projectId}:`, error);
    return fail(500, "internal", "The units can't be read");
  }
  const { units, ...head } = data;
  const body: UnitsApiResponse = { ...head, page, pageSize, total: units.length, units: units.slice((page - 1) * pageSize, page * pageSize) };
  return Response.json(body, { headers: { "Cache-Control": "no-store" } });
}
