import type { Point } from "@/lib/schema";

/**
 * Real photographs of the Marina towers (Wikimedia Commons, used unaltered apart from
 * recompression) and where each tower stands in them.
 */
export interface Photo {
  label: string;
  caption: string;
  src: string;
  size: [number, number];
  credit: { by: string; url: string; licence: string; licenceUrl: string };
}

const BY = { licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0/" };
const BY_SA = { licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0/" };

export const PHOTOS = {
  sunset: {
    label: "Sunset", caption: "From the sea at sunset",
    src: "/dubai-marina/photos/sunset.jpg", size: [6000, 4000],
    credit: { by: "Norlando Pobre", url: "https://commons.wikimedia.org/wiki/File:Dubai_Marina_Skyline.jpg", ...BY },
  },
  aerial: {
    label: "Aerial", caption: "From The View at the Palm, 240 m up",
    src: "/dubai-marina/photos/aerial.jpg", size: [6000, 4000],
    credit: { by: "dconvertini", url: "https://commons.wikimedia.org/wiki/File:The_View_at_the_Palm,_Dubai_-_53384867035.jpg", ...BY_SA },
  },
  wide: {
    label: "Harbour", caption: "Across Dubai Harbour from The View",
    src: "/dubai-marina/photos/aerial-wide.jpg", size: [6000, 4000],
    credit: { by: "dconvertini", url: "https://commons.wikimedia.org/wiki/File:The_View_at_the_Palm,_Dubai_-_53384431016.jpg", ...BY_SA },
  },
  canal: {
    label: "Canal", caption: "From the marina canal behind the towers",
    src: "/dubai-marina/photos/canal.jpg", size: [4608, 3059],
    credit: { by: "Fabio Achilli", url: "https://commons.wikimedia.org/wiki/File:Dubai_Marina_Aug2012.jpg", ...BY },
  },
} satisfies Record<string, Photo>;
export type PhotoId = keyof typeof PHOTOS;

/** Front = the sea side (what you see from the Palm); back = the canal side, inside the Marina. */
export type Side = "front" | "back";
export const SIDES: Side[] = ["front", "back"];

/**
 * A tower in one photo: its facade from the lowest visible floor (`from`) to the roof below any
 * crown, traced as [top-left, top-right, bottom-right, bottom-left] in image percent.
 */
export interface TowerShot { photo: PhotoId; facade: [Point, Point, Point, Point]; from: number; side?: Side }

/** Free photos of the canal side exist only for some towers; the rest show the front only. */
const back = (facade: TowerShot["facade"], from: number): TowerShot => ({ photo: "canal", facade, from, side: "back" });
export const sideOf = (shot: TowerShot): Side => shot.side ?? "front";

export const SHOTS: Record<string, TowerShot[]> = {
  "tower-a": [
    { photo: "sunset", facade: [[13.55, 23], [17.6, 23], [17.6, 63.5], [13.5, 63.5]], from: 9 },
    { photo: "aerial", facade: [[15.4, 20.1], [19.1, 20.1], [19.2, 57.6], [15.4, 57.6]], from: 5 },
    back([[59.9, 35.6], [63.6, 35.6], [64.3, 60.5], [60, 60.5]], 22),
  ],
  "tower-b": [
    { photo: "sunset", facade: [[27.6, 24], [32.7, 24], [32.9, 67], [27.4, 67]], from: 6 },
    { photo: "aerial", facade: [[28.5, 25.3], [33.1, 23.4], [33.3, 60], [28.6, 60]], from: 4 },
  ],
  "tower-c": [
    { photo: "sunset", facade: [[36.8, 12.4], [41.6, 12.4], [41.6, 38.5], [36.8, 38.5]], from: 49 },
    { photo: "aerial", facade: [[35.1, 12.2], [39.2, 11.7], [39.5, 35.6], [35.1, 35.6]], from: 48 },
  ],
  "tower-d": [
    { photo: "sunset", facade: [[41.7, 19.8], [46.5, 19.8], [46.6, 63], [41.6, 63]], from: 11 },
    { photo: "aerial", facade: [[40.1, 18.7], [44.2, 18.7], [44.5, 59], [40, 59]], from: 6 },
  ],
  "tower-e": [
    { photo: "sunset", facade: [[47.2, 38.5], [51.7, 38.5], [51.6, 66], [47.3, 66]], from: 6 },
    { photo: "aerial", facade: [[45, 44], [49.7, 44], [49.4, 63.7], [45.4, 63.7]], from: 2 },
  ],
  "tower-f": [
    { photo: "sunset", facade: [[55.9, 16], [60.8, 16], [60.8, 67.5], [55.9, 67.5]], from: 4 },
    { photo: "aerial", facade: [[51.5, 15.5], [55.9, 15.5], [56.1, 60], [51.4, 60]], from: 5 },
    back([[21.2, 6.8], [27.6, 6.8], [27.9, 17.5], [20.9, 17.5]], 84), // only the top shows above the towers in front
  ],
  "tower-g": [
    { photo: "sunset", facade: [[73.2, 25.5], [76.1, 25.5], [76.7, 67.5], [71.9, 67.5]], from: 5 },
    { photo: "aerial", facade: [[64.5, 30.9], [68.4, 30.9], [68.6, 58.6], [64.5, 58.6]], from: 7 },
  ],
  "tower-h": [
    { photo: "sunset", facade: [[77.9, 27], [82.7, 27], [82.6, 67.5], [79.2, 67.5]], from: 4 },
    { photo: "aerial", facade: [[69.1, 23.2], [73.1, 23.2], [73, 58.1], [69.4, 58.1]], from: 6 },
  ],
  "tower-i": [
    { photo: "aerial", facade: [[73.9, 17.3], [76.8, 17.3], [77, 58.1], [73.9, 58.1]], from: 5 },
    { photo: "wide", facade: [[46.75, 17.6], [48.1, 17.6], [48.1, 37], [46.75, 37]], from: 12 },
  ],
  "tower-j": [
    { photo: "aerial", facade: [[77, 41.7], [85.8, 41.7], [85.8, 90], [77.2, 90]], from: 2 },
    { photo: "wide", facade: [[48.4, 30.3], [52.4, 30.3], [52.5, 53.5], [48.6, 53.5]], from: 2 },
  ],
  "tower-k": [
    { photo: "aerial", facade: [[90.1, 56.2], [98.4, 56.2], [98.4, 89], [90.1, 89]], from: 2 },
    { photo: "wide", facade: [[54.85, 38.3], [58.9, 38.3], [58.9, 52.5], [54.9, 52.5]], from: 2 },
  ],
};

/**
 * Each visible floor's band on the facade, keyed by floor number. Bands come from a projective map
 * of the facade quad, so they stay evenly spaced in depth when the photo looks up at the tower.
 */
export function floorBands(shot: TowerShot, floors: number): Map<number, Point[]> {
  const [tl, tr, br, bl] = shot.facade;
  // Unit square (u right, v up) → quad (Heckbert's square-to-quad).
  const [x0, y0, x1, y1, x2, y2, x3, y3] = [...bl, ...br, ...tr, ...tl];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = det ? (dx3 * dy2 - dx2 * dy3) / det : 0;
  const h = det ? (dx1 * dy3 - dx3 * dy1) / det : 0;
  const map = (u: number, v: number): Point => {
    const w = g * u + h * v + 1;
    const x = ((x1 - x0 + g * x1) * u + (x3 - x0 + h * x3) * v + x0) / w;
    const y = ((y1 - y0 + g * y1) * u + (y3 - y0 + h * y3) * v + y0) / w;
    return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
  };
  const bands = new Map<number, Point[]>();
  const count = floors - shot.from + 1;
  for (let n = shot.from; n <= floors; n++) {
    const v0 = (n - shot.from) / count, v1 = (n - shot.from + 1) / count;
    bands.set(n, [map(0, v0), map(1, v0), map(1, v1), map(0, v1)]);
  }
  return bands;
}
