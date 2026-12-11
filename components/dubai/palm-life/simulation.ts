/**
 * Moves traffic, the monorail, boats and people over the photo. Runs on plain DOM nodes (no React
 * renders per frame): `update(dt)` advances everything and writes the SVG transforms.
 */
import { BOAT_LANES, IMG_W, OVERPASS_PATCH, WALKWAYS, along, metresPerPx, pxPerM, toPx } from "./geometry";
import { boat, el, person } from "./sprites";
import { createTraffic } from "./traffic";

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function createScene(root: SVGGElement) {
  const layer = (name: string) => el("g", { "data-layer": name }, root);
  // Order = depth: lagoon, road shadows, cars, the footbridge (cars pass under it), monorail, people.
  // (An SVG mask or blur filter here costs 60–80 % of the frame rate; a photo patch costs nothing.)
  const boats = layer("boats"), shadows = layer("shadows"), cars = layer("cars");
  el("image", { href: OVERPASS_PATCH.src, x: OVERPASS_PATCH.x, y: OVERPASS_PATCH.y, width: OVERPASS_PATCH.width, height: OVERPASS_PATCH.height }, root);
  const rail = layer("rail"), people = layer("people");
  const traffic = createTraffic({ shadows, cars, rail });

  // Boats cruise a lagoon lane, then turn round at the far end.
  const fleet = BOAT_LANES.flatMap((lane, i) =>
    Array.from({ length: i < 2 ? 2 : 1 }, () => ({
      lane, x: rand(lane.x0, lane.x1), dir: Math.random() < 0.5 ? 1 : -1, v: rand(5, 10),
      node: boat(boats, rand(8, 14)),
    })));
  function updateBoats(dt: number, draw: boolean) {
    for (const b of fleet) {
      const { y, x0, x1 } = b.lane;
      b.x += (b.dir * b.v * dt * pxPerM(y)) / (IMG_W / 100); // m/s → px/s → %/s
      if (b.x > x1 || b.x < x0) { b.dir *= -1; b.x = Math.min(x1, Math.max(x0, b.x)); }
      if (!draw) continue;
      const [px, py] = toPx(b.x, y);
      const edge = clamp01(Math.min(b.x - x0, x1 - b.x) / 1.5);
      b.node.setAttribute("transform", `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${(b.dir * pxPerM(y)).toFixed(3)} ${(pxPerM(y) * along(y)).toFixed(3)})`);
      b.node.setAttribute("opacity", (0.35 + 0.65 * edge).toFixed(2));
    }
  }

  // People walk a walkway end to end, then a new walker starts somewhere.
  const walkers: { path: [number, number][]; t: number; dir: 1 | -1; v: number; side: number; phase: number; sprite: ReturnType<typeof person> }[] = [];
  const spawnWalker = (anywhere: boolean) => {
    const path = WALKWAYS[Math.floor(Math.random() * WALKWAYS.length)];
    const dir = Math.random() < 0.5 ? 1 : -1;
    walkers.push({ path, dir, t: anywhere ? Math.random() : dir === 1 ? 0 : 1, v: rand(1.0, 1.5), side: rand(-0.3, 0.3), phase: rand(0, 6), sprite: person(people) });
  };
  for (let i = 0; i < 9; i++) spawnWalker(true);
  function updatePeople(dt: number, draw: boolean) {
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      const [[ax, ay], [bx, by]] = w.path;
      const [x0, y0] = toPx(ax, ay), [x1, y1] = toPx(bx, by);
      const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      const yPct = ay + (by - ay) * w.t;
      w.t += (w.dir * w.v * dt) / metresPerPx(ux, uy, yPct) / len;
      w.phase += dt * w.v * 5.5;
      if (w.t < 0 || w.t > 1) { w.sprite.g.remove(); walkers.splice(i, 1); spawnWalker(false); continue; }
      if (!draw) continue;
      const s = pxPerM(yPct);
      const px = x0 + (x1 - x0) * w.t - uy * w.side * s, py = y0 + (y1 - y0) * w.t + ux * w.side * s * along(yPct);
      const heading = (Math.atan2(-ux * w.dir, uy * w.dir) * 180) / Math.PI + 180;
      const swing = Math.sin(w.phase) * 0.2;
      w.sprite.g.setAttribute("transform", `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${s.toFixed(3)})`);
      w.sprite.legs.setAttribute("transform", `rotate(${heading.toFixed(1)})`);
      w.sprite.left.setAttribute("cy", swing.toFixed(3));
      w.sprite.right.setAttribute("cy", (-swing).toFixed(3));
    }
  }

  return {
    update(dt: number, draw = true) {
      traffic.update(dt, draw);
      updateBoats(dt, draw);
      updatePeople(dt, draw);
    },
    dispose() { root.replaceChildren(); },
  };
}
