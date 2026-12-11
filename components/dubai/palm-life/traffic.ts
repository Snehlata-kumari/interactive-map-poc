/**
 * Road traffic and monorail trains on their tracks. Every vehicle follows the one ahead (it brakes
 * to keep a safe gap), so queues form naturally. Southbound traffic is stopped at a red light in the
 * photo: live cars pull up behind that queue, wait, and are absorbed into it.
 */
import {
  FRAME_END_Y, MONORAIL, MONORAIL_END_Y, NORTH_LANES, SOUTH_LANES, SOUTH_QUEUE, TUNNEL_Y,
  along, pxPerM, toPx, trackFrame, type Track,
} from "./geometry";
import { train, vehicle, type VehicleKind } from "./sprites";

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Ground offset of shadows (sun high, behind-left of the camera), metres. */
const SUN = { x: 0.35, y: 0.25 };
const BRAKE = 3; // m/s²
const ACCEL = 2.2; // m/s²
const GAP = 2.2; // metres between bumpers when stopped

interface Mover {
  y: number; v: number; length: number; shadow: Element; body: Element; elevated?: boolean;
  /** Seconds stopped at the queue; after `patience` the car is absorbed into the photo's queue. */
  stopped: number; patience: number; absorbed: number;
}
interface Lane { track: Track; dir: 1 | -1; speed: number; from: number; to: number; stopAt?: number; next: number; movers: Mover[] }

/** Puts a sprite on its track: perspective scale, rotation, haze, and tunnel/absorb fades. */
function place(m: Mover, lane: Lane, fadeAt: number) {
  const { angle, lengthScale } = trackFrame(lane.track, m.y);
  const s = pxPerM(m.y);
  const [x, y] = toPx(lane.track(m.y), m.y);
  const turn = (lane.dir === 1 ? angle + 180 : angle).toFixed(2);
  const scale = `scale(${(s * 0.82).toFixed(3)} ${(s * lengthScale).toFixed(3)})`;
  const lift = m.elevated ? 1.6 : 0;
  m.body.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) ${scale}`);
  m.shadow.setAttribute("transform", `translate(${(x + (SUN.x + lift) * s).toFixed(1)} ${(y + (SUN.y + lift * 0.4) * s * along(m.y)).toFixed(1)}) rotate(${turn}) ${scale}`);
  const haze = 0.84 + 0.16 * clamp01((m.y - 31) / 45);
  const fade = clamp01((m.y - fadeAt) / 1.6) * haze * (1 - m.absorbed);
  m.body.setAttribute("opacity", fade.toFixed(2));
  m.shadow.setAttribute("opacity", (fade * 0.34).toFixed(2));
}

export function createTraffic(layers: { shadows: Element; cars: Element; rail: Element }) {
  const kindFor = (lane: number, lanes: number): VehicleKind => {
    const r = Math.random();
    if (lane >= lanes - 2 && r < 0.05) return "bus";
    return r < 0.12 ? "suv" : r < 0.16 ? "van" : "car";
  };
  const road = (tracks: Track[], dir: 1 | -1, speeds: number[], stops?: number[]): Lane[] =>
    tracks.map((track, i) => ({
      track, dir, speed: speeds[i], stopAt: stops?.[i], next: rand(0, 2), movers: [],
      from: dir === -1 ? FRAME_END_Y : TUNNEL_Y, to: dir === -1 ? TUNNEL_Y : FRAME_END_Y,
    }));
  const roads = [
    ...road(NORTH_LANES, -1, [22, 20, 18, 16]),
    ...road(SOUTH_LANES, 1, [21, 19, 17], SOUTH_QUEUE),
  ];
  // Beam 0 runs towards the camera, beam 1 away from it.
  const rails: Lane[] = MONORAIL.map((track, i) => ({
    track, dir: i === 0 ? 1 : -1, speed: 15, next: i === 0 ? rand(2, 12) : rand(15, 30), movers: [],
    from: i === 0 ? MONORAIL_END_Y : FRAME_END_Y + 4, to: i === 0 ? FRAME_END_Y + 4 : MONORAIL_END_Y,
  }));

  const spawn = (lane: Lane, isRail: boolean, laneIndex: number, lanes: number) => {
    const last = lane.movers[lane.movers.length - 1];
    // Backed up to the entrance: wait.
    if (last && Math.abs(last.y - lane.from) * trackFrame(lane.track, lane.from).metresPerPercent < last.length + 8) return 0.5;
    const sprite = isRail ? { elevated: true, ...train(layers.shadows, layers.rail) } : vehicle(kindFor(laneIndex, lanes), layers.shadows, layers.cars);
    lane.movers.push({ ...sprite, y: lane.from, v: lane.speed, stopped: 0, patience: rand(2.5, 6), absorbed: 0 });
    return isRail ? rand(40, 70) : Math.random() < 0.3 ? rand(1.1, 1.6) : rand(1.6, 5.5);
  };

  function advance(lane: Lane, dt: number, draw: boolean, fadeAt: number) {
    let leader: Mover | undefined;
    lane.movers = lane.movers.filter((m) => {
      const mpp = trackFrame(lane.track, m.y).metresPerPercent;
      // Distance to whatever is ahead: the car in front, else the end of the photo's queue.
      let room = Infinity;
      if (leader) room = (leader.y - m.y) * lane.dir * mpp - (leader.length + m.length) / 2 - GAP;
      // (Clamped at 0: a car that overshot the line in one big step must still stay put.)
      else if (lane.stopAt !== undefined) room = Math.max(0, (lane.stopAt - m.y) * lane.dir * mpp);
      const target = Math.min(lane.speed, Math.sqrt(2 * BRAKE * Math.max(0, room)));
      m.v = target < m.v ? target : Math.min(target, m.v + ACCEL * dt);
      m.y += (lane.dir * m.v * dt) / mpp;

      const queued = !leader && lane.stopAt !== undefined && m.v < 0.3;
      m.stopped = queued || (leader && leader.stopped > 0 && m.v < 0.3) ? m.stopped + dt : 0;
      if (queued && m.stopped > m.patience) m.absorbed = Math.min(1, m.absorbed + dt / 1.5);

      const gone = m.absorbed >= 1 || (lane.dir === 1 ? m.y > lane.to : m.y < lane.to);
      if (gone) { m.shadow.remove(); m.body.remove(); return false; }
      if (draw) place(m, lane, fadeAt);
      // A car fading into the queue no longer holds up the one behind it.
      if (m.absorbed === 0) leader = m;
      return true;
    });
  }

  return {
    update(dt: number, draw: boolean) {
      roads.forEach((lane, i) => {
        const lanes = i < NORTH_LANES.length ? NORTH_LANES.length : SOUTH_LANES.length;
        if ((lane.next -= dt) <= 0) lane.next = spawn(lane, false, i < NORTH_LANES.length ? i : i - NORTH_LANES.length, lanes);
        advance(lane, dt, draw, TUNNEL_Y);
      });
      for (const lane of rails) {
        if ((lane.next -= dt) <= 0) lane.next = spawn(lane, true, 0, 1);
        advance(lane, dt, draw, MONORAIL_END_Y);
      }
    },
  };
}
