import type { Building } from "../marina/buildings";
import { UNITS_PER_FLOOR, floorUnits, parseFloor } from "../building/floors";
import { planFor } from "./plans";

export type Mode = "plan" | "vr" | "plot";

/**
 * The segments after a tower's URL: floor-<n> [/ apartment-<number> [/ vr | plot [/ <room>]]].
 * Returns null when any of them is not part of this tower.
 */
export function parseApartmentPath(segments: string[] = [], building: Building) {
  const [f, a, m, room, ...rest] = segments;
  const floor = parseFloor(f, building.floors);
  if (!floor || rest.length) return null;
  if (a === undefined) return { floor };
  const number = Number(a.match(/^apartment-(\d+)$/)?.[1]);
  const index = number - floor * 100 - 1;
  if (!Number.isInteger(index) || index < 0 || index >= UNITS_PER_FLOOR) return null;
  const unit = floorUnits(building, floor)[index];
  const mode: Mode | undefined = m === undefined ? "plan" : m === "vr" || m === "plot" ? m : undefined;
  if (!mode || (room !== undefined && (mode !== "plot" || !planFor(unit.type).rooms.some((r) => r.id === room)))) return null;
  return { floor, unit, mode, room };
}
