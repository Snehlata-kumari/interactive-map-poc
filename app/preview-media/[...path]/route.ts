import { EDITOR_URL, previewEnabled } from "@/lib/preview";

/** A file from the editor's public/ for /preview (lib/preview.ts), passed
 *  through so it is same-origin here: video byte ranges (orbit frames, seeking)
 *  and next/image keep working. Off in production unless PREVIEW=1. */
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
  for (const h of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Last-Modified", "Content-Security-Policy"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }
  // A published file's name is never reused (the editor's /published/…).
  headers.set("Cache-Control", upstream.ok && path[0] === "published" ? "public, max-age=31536000, immutable" : "no-store");
  return new Response(upstream.body, { status: upstream.status, headers });
}
