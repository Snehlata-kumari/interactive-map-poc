import { redirect } from "next/navigation";
import { SceneRoute } from "@/components/scene/scene-route";
import { CONTENT_SOURCE } from "@/lib/config";
import { LOCAL_PROJECT } from "@/lib/local-project";

/** Every scene: `/` = root, `/masterplan/phase-1` = its parent chain.
 *  With no main project (empty data/project.json), `/` opens the POCs. */
export default async function ScenePage({ params }: { params: Promise<{ scene?: string[] }> }) {
  const { scene = [] } = await params;
  if (CONTENT_SOURCE === "local" && !LOCAL_PROJECT.scenes.length && !scene.length) redirect("/poc");
  return <SceneRoute segments={scene} />;
}
