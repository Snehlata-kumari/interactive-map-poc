import type { Point } from "@/lib/schema";

/**
 * Places on /palm-jumeirah/wide/palm-jumeirah-wide.jpg (image percent), traced on the photo:
 * ISS065-E-746, NASA JSC (public domain), cropped to the Palm and the coast around it.
 * Image up ≈ north-west: Dubai Marina lies left of the Palm, Jumeirah to the right.
 */
export const WIDE_IMAGE = "/palm-jumeirah/wide/palm-jumeirah-wide.jpg";
export const WIDE_SIZE: [number, number] = [4287, 2301];
export const WIDE_CREDIT_URL = "https://commons.wikimedia.org/wiki/File:ISS065-E-746_-_View_of_Earth.jpg";

/** Dubai Marina: the tower-lined channel between JBR beach and Sheikh Zayed Road. */
export const MARINA_AREA: Point[] = [
  [22.86, 71.95], [28.57, 71.3], [34.42, 70.66], [38.32, 71.47], [40.26, 73.4], [40.91, 76.63],
  [39.61, 79.85], [36.37, 81.63], [29.87, 82.27], [25.33, 81.95], [23.12, 79.85], [22.34, 75.82],
];
export const MARINA_PIN: Point = [31.5, 72];
export const MARINA_CENTRE: Point = [31.6, 76.6];

export type PalmPlaceKind = "cafe" | "mall" | "beach" | "hotel" | "workspace";
export interface PalmPlace {
  id: string;
  name: string;
  kind: PalmPlaceKind;
  at: Point;
  /** Resorts on the crescent need their popup below so it remains in view. */
  popup?: "above" | "below";
}

/**
 * Useful Palm destinations, plotted by hand against this satellite frame.
 * Each category has its own map-pin icon in the map chrome so it stays the
 * same usable size as the map pans or zooms.
 */
export const PALM_PLACES: PalmPlace[] = [
  { id: "atlantis", name: "Atlantis, The Palm", kind: "hotel", at: [49.2, 13.1], popup: "below" },
  { id: "palm-mall", name: "Palm Jumeirah Mall", kind: "mall", at: [49.6, 39.4] },
  { id: "koko-bay", name: "Koko Bay", kind: "cafe", at: [43.8, 35.8] },
  { id: "palm-west-beach", name: "Palm West Beach", kind: "beach", at: [42.1, 32.2] },
  { id: "andaz-workspace", name: "Andaz x Mokha 1450 Co-Working Lounge", kind: "workspace", at: [53.1, 39.5] },
];

/** Plain labels (not clickable). */
export const PLACES: { name: string; at: Point; kind: "place" | "water" }[] = [
  { name: "Palm Jumeirah", at: [48.1, 27.4], kind: "place" },
  { name: "Bluewaters Island", at: [23.9, 58.5], kind: "place" },
  { name: "Dubai Harbour", at: [36.8, 54.5], kind: "place" },
  { name: "Arabian Gulf", at: [16, 24], kind: "water" },
];
