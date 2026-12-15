import { unitAt } from "./orbit.mjs";
import type { Hotspot, Orbit, Point } from "./schema";

/** An orbit scene's hotspots as drawn on a frame: units with a `slot` placed
 *  on the building there, those facing away left out. */
export function placeOnOrbit<H extends Hotspot>(orbit: Orbit, hotspots: H[], frame: number): H[] {
  return hotspots.flatMap((h) => {
    if (!h.slot) return [h];
    if (!orbit.tower) return [];
    const points = unitAt(orbit.tower, h.slot, frame) as Point[] | null;
    return points ? [{ ...h, points }] : [];
  });
}
