import { loadPocFile } from "@/lib/poc-projects";
import { unitsResponse, unitsSource } from "@/lib/server/units-api";

/** A POC's live units, from the API its project.json describes (`dataSource`). */
export async function GET(_request: Request, { params }: { params: Promise<{ poc: string }> }) {
  const { poc } = await params;
  const file = await loadPocFile(poc);
  if (!file || !unitsSource(file, poc)) return Response.json([], { status: 404 });
  return unitsResponse(file, poc);
}
