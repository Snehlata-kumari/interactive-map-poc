import type { Metadata } from "next";
import { ProjectProvider } from "@/components/project-provider";
import { PlacementSwitch } from "@/components/svg-placement/placement-switch";
import type { ContractProject } from "@/contract/schema.ts";
import projectJson from "@/data/project.json";
import { LOCAL_PROJECT } from "@/lib/local-project";
import { liveUnits } from "@/lib/server/units-api";

export const metadata: Metadata = {
  title: LOCAL_PROJECT.name || "Interactive map",
};

/** The map's routes only: project data + the SVG placement switch. Pages
 *  outside this group (e.g. /documentation) never load data/project.json. */
export default function MapLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProjectProvider live={liveUnits(projectJson as unknown as ContractProject, "", "/api/units")}>
      {children}
      {/* SVG placement tool toggle (NEXT_PUBLIC_SVG_PLACEMENT, default: dev only). */}
      <PlacementSwitch />
    </ProjectProvider>
  );
}
