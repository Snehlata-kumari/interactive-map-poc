import type { Point } from "@/lib/schema";

/**
 * Dubai Marina towers in /palm-jumeirah/tour/marina.jpg ("The View at the Palm, Dubai" by
 * dconvertini, CC BY-SA 2.0), outlines traced on the photo in image percent.
 *
 * SAMPLE DATA: the names, floor counts, apartment mixes and prices are placeholders to show the flow.
 * Replace them with the real building names and listings. `status` is what the photo shows.
 */
export const MARINA_IMAGE = "/palm-jumeirah/tour/marina.jpg";
export const MARINA_SIZE: [number, number] = [3840, 2560];
export const MARINA_CREDIT_URL = "https://commons.wikimedia.org/wiki/File:The_View_at_the_Palm,_Dubai_-_53384867035.jpg";

export type Status = "ready" | "construction";
export const STATUS: Record<Status, { label: string; color: string }> = {
  ready: { label: "Ready to move in", color: "#91eee4" },
  construction: { label: "Under construction", color: "#f5c46b" },
};

export interface Apartment { type: string; sqft: [number, number]; available: number; fromAed: number }
export interface Building { id: string; name: string; status: Status; floors: number; outline: Point[]; apartments: Apartment[] }

const TYPES: [string, [number, number], number][] = [
  ["Studio", [420, 520], 1], ["1 bedroom", [750, 950], 1.7], ["2 bedrooms", [1150, 1450], 2.8], ["3 bedrooms", [1700, 2200], 4.3],
];
/** Sample mix: units available per type (0 = none) and the studio price in AED. */
const mix = (available: number[], studioAed: number): Apartment[] =>
  TYPES.map(([type, sqft, factor], i) => ({ type, sqft, available: available[i], fromAed: Math.round((studioAed * factor) / 5000) * 5000 }));

const tower = (letter: string, status: Status, floors: number, outline: Point[], available: number[], studioAed: number): Building =>
  ({ id: `tower-${letter.toLowerCase()}`, name: `Marina Tower ${letter}`, status, floors, outline, apartments: mix(available, studioAed) });

export const BUILDINGS: Building[] = [
  tower("A", "ready", 60, [[15.4, 20.1], [16.4, 15.5], [17.2, 11.1], [18.1, 15.5], [19.1, 20.1], [19.2, 57.6], [15.4, 57.6]], [3, 8, 5, 2], 950000),
  tower("B", "ready", 75, [[28.5, 25.3], [30.9, 21.1], [32.5, 20.6], [33.1, 23.4], [33.3, 60], [28.6, 60]], [0, 4, 6, 1], 880000),
  tower("C", "ready", 90, [[35.1, 12.2], [35.9, 7], [37.3, 8.4], [38.1, 6.4], [39.2, 11.7], [39.5, 35.6], [35.1, 35.6]], [2, 5, 3, 3], 1100000),
  tower("D", "ready", 80, [[40.1, 18.7], [41.2, 15.5], [42.2, 13.9], [43.2, 15.5], [44.2, 18.7], [44.5, 59], [40, 59]], [4, 7, 4, 0], 900000),
  tower("E", "ready", 45, [[45, 44], [49.7, 44], [49.4, 63.7], [45.4, 63.7]], [6, 9, 2, 0], 780000),
  tower("F", "ready", 95, [[51.5, 15.5], [52.5, 10.8], [53.8, 9.4], [55, 10.8], [55.9, 15.5], [56.1, 60], [51.4, 60]], [1, 6, 7, 4], 1050000),
  tower("G", "ready", 85, [[64.5, 30.9], [65.9, 21.1], [67.5, 19.2], [68.4, 30.9], [68.6, 58.6], [64.5, 58.6]], [2, 3, 5, 2], 990000),
  tower("H", "ready", 73, [[69.1, 23.2], [73.1, 23.2], [73, 58.1], [69.4, 58.1]], [0, 5, 4, 2], 1150000),
  tower("I", "construction", 70, [[73.9, 17.3], [76.8, 17.3], [77, 58.1], [73.9, 58.1]], [10, 18, 12, 6], 820000),
  tower("J", "construction", 48, [[77, 41.7], [85.8, 41.7], [85.8, 90], [77.2, 90]], [14, 22, 16, 8], 1200000),
  tower("K", "construction", 42, [[90.1, 56.2], [98.4, 56.2], [98.4, 89], [90.1, 89]], [12, 20, 14, 6], 1250000),
];

export const buildingById = (id?: string) => BUILDINGS.find((b) => b.id === id);
