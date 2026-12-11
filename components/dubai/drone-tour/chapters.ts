/**
 * The drone tour of Palm Jumeirah: one chapter per shot. Each chapter flies a camera from `from` to
 * `to` (focus point in image percent, zoom ≥ 1 over a screen-filling fit) while its caption plays.
 * `target` is where the shot looks, in percent of the orbit photo, for the mini-map.
 */
export interface Camera { x: number; y: number; zoom: number }
/** A place name pinned to the photo; `below` hangs it under its point (near the top edge). */
export interface Label { text: string; x: number; y: number; below?: boolean }
export interface Chapter {
  id: string;
  kicker: string;
  title: string;
  text: string;
  image: string;
  size: [number, number];
  alt: string;
  from: Camera;
  to: Camera;
  seconds: number;
  target: [number, number];
  altitude: string;
  credit: { by: string; url: string; licence: string; licenceUrl?: string };
  /** Animate the traffic, monorail, boats and people of the main Palm photo. */
  life?: boolean;
  labels?: Label[];
}

const ORBIT = "/palm-jumeirah/tour/orbit.jpg";
const ORBIT_SIZE: [number, number] = [3520, 2200];
const PHOTO: [number, number] = [3840, 2560];
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;
const BY_SA = { licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0/" };
/** "The View at the Palm, Dubai" series by dconvertini, 13 Nov 2022, via Wikimedia Commons (unaltered). */
const view = (id: string) => ({ by: "dconvertini", url: commons(`The_View_at_the_Palm,_Dubai_-_${id}.jpg`), ...BY_SA });
const NASA = { by: "NASA JSC, ISS065-E-746", url: commons("ISS065-E-746_-_View_of_Earth.jpg"), licence: "public domain" };
const FROM_THE_VIEW = "240 m · The View";

/** Where The View (on the trunk) is on the orbit photo: every drone shot is taken from here. */
export const CAMERA_AT: [number, number] = [52, 50];

const ORBIT_LABELS: Label[] = [
  { text: "Atlantis, The Palm", x: 49, y: 7, below: true },
  { text: "The crescent", x: 29, y: 32 },
  { text: "16 fronds", x: 62, y: 22 },
  { text: "The trunk · The View", x: 52, y: 52 },
];

export const CHAPTERS: Chapter[] = [
  {
    id: "orbit", kicker: "From orbit", title: "Palm Jumeirah", seconds: 12,
    text: "An island of reclaimed sand off Dubai's coast, shaped like a palm tree: a trunk, 16 fronds and a crescent breakwater around them. Seen here from the International Space Station.",
    image: ORBIT, size: ORBIT_SIZE, alt: "Palm Jumeirah and the Dubai coast photographed from the International Space Station",
    from: { x: 50, y: 42, zoom: 1 }, to: { x: 51, y: 40, zoom: 1.45 }, target: [50, 35], altitude: "≈ 420 km · ISS",
    credit: NASA, labels: ORBIT_LABELS,
  },
  {
    id: "atlantis", kicker: "Down the trunk", title: "Atlantis, The Palm", seconds: 13, life: true,
    text: "From The View, 240 m up The Palm Tower, the trunk road and the Palm Monorail run straight to Atlantis on the crescent. The resort opened in 2008, the monorail a year later.",
    image: "/palm-jumeirah/palm-jumeirah-view.jpg", size: [5979, 3986],
    alt: "The trunk road and monorail of Palm Jumeirah leading to Atlantis on the crescent",
    from: { x: 50, y: 62, zoom: 1.05 }, to: { x: 49, y: 42, zoom: 1.55 }, target: [49, 8], altitude: FROM_THE_VIEW,
    credit: view("53384430701"),
  },
  {
    id: "fronds", kicker: "The fronds", title: "Villas on the water", seconds: 11,
    text: "Sixteen fronds of beachfront villas, each with its own beach on a sheltered lagoon. Beyond them, Royal Atlantis rises on the crescent.",
    image: "/palm-jumeirah/tour/fronds.jpg", size: PHOTO, alt: "Rows of villa-lined fronds with Royal Atlantis on the crescent beyond",
    from: { x: 70, y: 70, zoom: 1.35 }, to: { x: 32, y: 36, zoom: 1.2 }, target: [58, 20], altitude: FROM_THE_VIEW,
    credit: view("53384867430"),
  },
  {
    id: "crescent", kicker: "The crescent", title: "A ring of resorts", seconds: 11,
    text: "Hotels line the crescent, the 11 km breakwater that shelters the whole Palm from the open Gulf.",
    image: "/palm-jumeirah/tour/east-crescent.jpg", size: PHOTO, alt: "Resort hotels on the eastern crescent, with Burj Al Arab in the distance",
    from: { x: 35, y: 60, zoom: 1.1 }, to: { x: 66, y: 38, zoom: 1.5 }, target: [70, 32], altitude: FROM_THE_VIEW,
    credit: view("53383512772"),
  },
  {
    id: "burj", kicker: "Across the water", title: "Burj Al Arab", seconds: 10,
    text: "East along the coast, the sail-shaped hotel stands on its own island, beside the wave of Jumeirah Beach Hotel.",
    image: "/palm-jumeirah/tour/burj-al-arab.jpg", size: PHOTO, alt: "Burj Al Arab and Jumeirah Beach Hotel across the sea",
    from: { x: 50, y: 55, zoom: 1 }, to: { x: 45, y: 42, zoom: 1.7 }, target: [97, 60], altitude: FROM_THE_VIEW,
    credit: view("53384742934"),
  },
  {
    id: "mainland", kicker: "Back to the mainland", title: "The trunk", seconds: 11,
    text: "The trunk carries the main road and the monorail back to the mainland, past apartment towers and towards Dubai's skyline.",
    image: "/palm-jumeirah/tour/mainland.jpg", size: PHOTO, alt: "The trunk of the Palm with its road and monorail leading to the Dubai skyline",
    from: { x: 55, y: 78, zoom: 1.3 }, to: { x: 52, y: 35, zoom: 1.12 }, target: [53, 72], altitude: FROM_THE_VIEW,
    credit: view("53384610568"),
  },
  {
    id: "marina", kicker: "South-west", title: "Dubai Marina", seconds: 10,
    text: "The towers of Dubai Marina, with yachts moored along the shore below.",
    image: "/palm-jumeirah/tour/marina.jpg", size: PHOTO, alt: "Dubai Marina towers above a harbour full of yachts",
    from: { x: 45, y: 72, zoom: 1.2 }, to: { x: 38, y: 35, zoom: 1.3 }, target: [26, 80], altitude: FROM_THE_VIEW,
    credit: view("53384867035"),
  },
  {
    id: "whole", kicker: "The complete Palm", title: "That's Palm Jumeirah", seconds: 12,
    text: "Atlantis, the fronds, the crescent and the trunk, from the space station down to the beach. Replay the flight, or jump to any shot on the map.",
    image: ORBIT, size: ORBIT_SIZE, alt: "The whole of Palm Jumeirah from the International Space Station",
    from: { x: 52, y: 48, zoom: 1.7 }, to: { x: 50, y: 42, zoom: 1 }, target: [50, 35], altitude: "≈ 420 km · ISS",
    credit: NASA, labels: ORBIT_LABELS,
  },
];
