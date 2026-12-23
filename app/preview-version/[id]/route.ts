import { EDITOR_URL, previewEnabled } from "@/lib/preview";

/** The version of a previewed project, asked by its open page (components/preview-live.tsx) to follow saves in the editor. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!previewEnabled()) return new Response("Not found", { status: 404 });
  const res = await fetch(`${EDITOR_URL}/api/projects/${encodeURIComponent((await params).id)}?version=1`, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return Response.json({ error: "No version" }, { status: 502 });
  const { version } = (await res.json()) as { version: string };
  return Response.json({ version }, { headers: { "Cache-Control": "no-store" } });
}
