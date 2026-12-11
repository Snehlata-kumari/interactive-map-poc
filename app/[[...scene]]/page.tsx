import { UaeMap } from "@/components/dubai/uae-map";
import { SceneRoute } from "@/components/scene/scene-route";

/** Every scene: `/` = root, `/masterplan/phase-1` = its parent chain. */
export default async function ScenePage({
  params,
}: {
  params: Promise<{ scene?: string[] }>;
}) {
  const { scene = [] } = await params;
  return scene.length === 0 ? <UaeMap /> : <SceneRoute segments={scene} />;
}
