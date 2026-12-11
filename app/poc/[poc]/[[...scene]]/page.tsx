import { SceneRoute } from "@/components/scene/scene-route";

/** A POC's scenes: `/poc/<slug>` = its root, then the path walked. */
export default async function PocScenePage({ params }: { params: Promise<{ scene?: string[] }> }) {
  const { scene = [] } = await params;
  return <SceneRoute segments={scene} />;
}
