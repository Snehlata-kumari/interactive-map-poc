import type { ContractProject } from "@/contract/schema.ts";
import projectJson from "@/data/project.json";
import { getUnits } from "@/lib/server/content";
import { unitsResponse, unitsSource } from "@/lib/server/units-api";

const FILE = projectJson as unknown as ContractProject;

/** BFF: the main project's live units: from the API its `dataSource` describes,
 *  else UNITS_API_URL as is, normalized to Unit[] (`?scene=` narrows). */
export async function GET(request: Request) {
  if (unitsSource(FILE, "")) return unitsResponse(FILE, "");
  const scene = new URL(request.url).searchParams.get("scene");
  try {
    const { value, stale } = await getUnits();
    const units = scene ? value.filter((u) => !u.scene || u.scene === scene) : value;
    return Response.json(units, { headers: { "Cache-Control": "no-store", "X-Content-Stale": String(stale) } });
  } catch (error) {
    console.error("[bff] /api/units:", error);
    return Response.json([], { status: 502 });
  }
}
