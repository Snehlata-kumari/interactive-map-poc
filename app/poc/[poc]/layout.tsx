import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PocSwitcher } from "@/components/poc/poc-switcher";
import { ProjectProvider } from "@/components/project-provider";
import { PlacementSwitch } from "@/components/svg-placement/placement-switch";
import { loadPocFile, loadPocProject } from "@/lib/poc-projects";
import { POCS, getPoc } from "@/lib/pocs";
import { liveUnits } from "@/lib/server/units-api";

export const dynamicParams = false;
// POCs with their own pages (app/poc/<slug>/) are not project.json viewers.
export const generateStaticParams = () => POCS.filter((p) => !p.pages).map((p) => ({ poc: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ poc: string }> }): Promise<Metadata> {
  const poc = getPoc((await params).poc);
  return { title: poc ? `${poc.name} · POC` : "POC" };
}

/** One POC: its own project.json under /poc/<slug>, with the POC switcher. */
export default async function PocLayout({ children, params }: { children: React.ReactNode; params: Promise<{ poc: string }> }) {
  const { poc } = await params;
  const project = getPoc(poc) && (await loadPocProject(poc));
  if (!project) notFound();
  // Its own API, if the file describes one and the server knows its address.
  const live = liveUnits((await loadPocFile(poc))!, poc, `/api/poc/${poc}/units`);
  return (
    <ProjectProvider project={project} live={live} base={`/poc/${poc}`} actions={<PocSwitcher current={poc} />}>
      {children}
      <PlacementSwitch />
    </ProjectProvider>
  );
}
