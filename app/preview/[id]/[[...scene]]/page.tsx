import { SceneRoute } from "@/components/scene/scene-route";

/** A previewed project's scenes: `/preview/<id>` = its root, then the path walked. */
export default async function PreviewScenePage({ params }: { params: Promise<{ scene?: string[] }> }) {
  const { scene = [] } = await params;
  return <SceneRoute segments={scene} />;
}
