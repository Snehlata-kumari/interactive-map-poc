/** Client-visible switches (NEXT_PUBLIC_*, inlined at build). */

/** "local": data/project.json only, no server needed.
 *  "api": the BFF's /api/project (project.json + content API) and live
 *  /api/units; falls back to project.json if the BFF fails. */
export const CONTENT_SOURCE: "local" | "api" =
  process.env.NEXT_PUBLIC_CONTENT_SOURCE === "api" ? "api" : "local";

/** Orbit scenes (a drone video round a building): "1" turns the building by
 *  itself, sweeping between the video's ends and pausing while the visitor
 *  drags, zooms or has a unit open; otherwise (default) it only turns when dragged. */
export const ORBIT_AUTOPLAY = process.env.NEXT_PUBLIC_ORBIT_AUTOPLAY === "1";

/** How often live units are refreshed (ms). */
export const UNITS_REFRESH_MS = 60_000;
