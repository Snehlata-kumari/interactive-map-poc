import type { Building } from "../marina/buildings";

/**
 * SAMPLE DATA: the units on each floor are generated from the tower's apartment mix (same input,
 * same floor, every time) so the flow can be shown. Replace with the real inventory per floor.
 */
export interface Unit { number: number; type: string; sqft: number; priceAed: number; available: boolean; facing: "Marina" | "City" }

export const UNITS_PER_FLOOR = 4;
/** Colour of a floor band with nothing left to sell. */
export const SOLD_OUT = "#9aa5ad";

/** Small deterministic hash → [0, 1). */
function rand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export function floorUnits(building: Building, floor: number): Unit[] {
  const types = building.apartments;
  const stock = types.reduce((n, a) => n + a.available, 0);
  // Share of units still on sale: what the tower has available, more of it higher up for new towers.
  const share = Math.min(0.9, (stock / 60) * (building.status === "construction" ? 1.5 : 1));
  return Array.from({ length: UNITS_PER_FLOOR }, (_, i) => {
    const pick = types[Math.floor(rand(`${building.id}-${floor}-${i}-t`) * types.length)];
    const sqft = Math.round(pick.sqft[0] + (pick.sqft[1] - pick.sqft[0]) * rand(`${building.id}-${floor}-${i}-s`));
    const premium = 1 + floor * 0.009 + (i < 2 ? 0.06 : 0); // higher floors and marina-facing cost more
    return {
      number: floor * 100 + i + 1,
      type: pick.type,
      sqft,
      priceAed: Math.round((pick.fromAed * premium * (sqft / pick.sqft[0])) / 5000) * 5000,
      available: pick.available > 0 && rand(`${building.id}-${floor}-${i}-a`) < share,
      facing: i < 2 ? "Marina" : "City",
    };
  });
}

export const availableOn = (building: Building, floor: number) => floorUnits(building, floor).filter((u) => u.available).length;

/** "floor-24" → 24 (undefined when it is not a floor of this tower). */
export function parseFloor(segment: string | undefined, floors: number) {
  const n = Number(segment?.match(/^floor-(\d+)$/)?.[1]);
  return Number.isInteger(n) && n >= 1 && n <= floors ? n : undefined;
}
