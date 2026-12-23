/**
 * Preview of a project still in the editor (interactive-map-editor), in dev or with PREVIEW=1:
 * /preview/<id> fetches it over HTTP from the editor's
 * GET /api/projects/<id>?format=contract (the project contract's format) and
 * shows it with this site's viewer. `live-…` ids are projects the deployed
 * editor sent to its own storage ("View on POC"). No code is shared between the repos.
 * Server side only.
 */
import fs from "node:fs";
import path from "node:path";
import { validateProject, type Issue } from "@/contract/validate.ts";
import { toProject } from "./project";
import type { Project } from "./schema";

/** Where the editor runs (`npm run dev` there: port 3001). */
export const EDITOR_URL = (process.env.EDITOR_URL ?? "http://localhost:3001").replace(/\/$/, "");

/** Previews are for development: off in a production build unless PREVIEW=1. */
export const previewEnabled = () => process.env.NODE_ENV !== "production" || process.env.PREVIEW === "1";

/** Files under this site's public/ are served from here; others come from the
 *  editor through /preview-media (same origin, so videos and next/image work). */
export const MEDIA_PREFIX = "/preview-media";

const PUBLIC = path.join(process.cwd(), "public");
const isLocalPath = (s: string) => /^\/[^/]/.test(s) && /\.[a-z0-9]{2,5}$/i.test(s);
const here = (p: string) => {
  const file = path.join(PUBLIC, p);
  return file.startsWith(PUBLIC + path.sep) && fs.existsSync(file);
};

/** Every root-relative file path this site doesn't have, pointed at the editor's copy. */
function withEditorMedia<T>(node: T): T {
  if (typeof node === "string") return (isLocalPath(node) && !here(node) ? `${MEDIA_PREFIX}${node}` : node) as T;
  if (Array.isArray(node)) return node.map(withEditorMedia) as T;
  if (node && typeof node === "object") return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, withEditorMedia(v)])) as T;
  return node;
}

export type PreviewResult =
  | { ok: true; project: Project; issues: Issue[] }
  | { ok: false; status: number; message: string };

/** The editor's project `id` ("current" = the one open there), ready for the viewer. */
export async function loadPreview(id: string): Promise<PreviewResult> {
  const url = `${EDITOR_URL}/api/projects/${encodeURIComponent(id)}?format=contract`;
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch {
    return { ok: false, status: 502, message: `The editor isn't reachable at ${EDITOR_URL}. Start it (npm run dev in interactive-map-editor) or set EDITOR_URL.` };
  }
  if (res.status === 404 && id.startsWith("live-")) return { ok: false, status: 404, message: "This project isn't shared any more. Open it in the editor and press “View on POC” again." };
  if (res.status === 404) return { ok: false, status: 404, message: `The editor has no project "${id}". Names are listed at ${EDITOR_URL}/api/projects; "current" is the open one.` };
  if (!res.ok) return { ok: false, status: res.status, message: `The editor answered ${res.status} for ${url}.` };
  const json: unknown = await res.json();
  const issues = validateProject(json);
  return { ok: true, project: toProject(withEditorMedia(json)), issues };
}
