import { referenceUnits } from "@/lib/server/reference-api";

/** The reference Units API (contract/units-api.ts): made-up units, for clients to try and the POCs to run on. */
export async function GET(request: Request, { params }: { params: Promise<{ project: string }> }) {
  return referenceUnits(request, (await params).project);
}
