import { EDITOR_URL, previewEnabled } from "@/lib/preview";

/** A file from the editor's public/ for /preview (lib/preview.ts), passed
 *  through so it is same-origin here: video byte ranges (orbit frames, seeking)
 *  and next/image keep working. Dev only. */
export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!previewEnabled()) return new Response("Not found", { status: 404 });
  const { path } = await params;
  if (path.some((p) => p === ".." || p.includes("\\"))) return new Response("Bad path", { status: 400 });
  const range = request.headers.get("Range");
  let upstream: Response;
  try {
    upstream = await fetch(`${EDITOR_URL}/${path.map(encodeURIComponent).join("/")}`, { headers: range ? { Range: range } : {}, cache: "no-store" });
  } catch {
    return new Response(`The editor isn't reachable at ${EDITOR_URL}`, { status: 502 });
  }
  const headers = new Headers();
  for (const h of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Last-Modified"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  headers.set("Cache-Control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers });
}
