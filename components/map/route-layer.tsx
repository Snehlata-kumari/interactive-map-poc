"use client";

import { useId } from "react";
import { routeSettings, routeText } from "@/contract/routes.ts";
import type { Point, Route, RouteSettings } from "@/lib/schema";
import { useStage } from "./map-stage";

type Px = { x: number; y: number };

/** An arc between two points, bowed upwards, as a list of points (no route was drawn). */
function arc(a: Px, b: Px): Px[] {
  const lift = Math.hypot(b.x - a.x, b.y - a.y) * 0.2;
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift };
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

/** The point halfway along a line. */
function halfway(line: Px[]): Px {
  const lengths = line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.y - line[i].y));
  let left = lengths.reduce((s, n) => s + n, 0) / 2;
  for (const [i, n] of lengths.entries()) {
    if (n && left <= n) return { x: line[i].x + ((line[i + 1].x - line[i].x) * left) / n, y: line[i].y + ((line[i + 1].y - line[i].y) * left) / n };
    left -= n;
  }
  return line[0];
}

/** The route to the picked place: a line on the map (scene.routes) with its
 *  time and distance halfway, as project.routes says. Drawn unscaled, so the
 *  line keeps its width at any zoom. */
export function RouteLayer({ route, from, to, settings }: { route: Route; from: Point; to: Point; settings?: RouteSettings }) {
  const { toScreen } = useStage();
  const mask = useId();
  const s = routeSettings(settings);
  const color = route.color ?? s.color;
  const line = route.via?.length ? [from, ...route.via, to].map(toScreen) : arc(toScreen(from), toScreen(to));
  const d = `M${line.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`;
  const text = routeText(route, settings);
  const mid = halfway(line);
  const common = { d, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <div className="pointer-events-none absolute inset-0" data-route={route.id}>
      <svg aria-hidden className="absolute inset-0 size-full">
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <path {...common} stroke="#fff" strokeWidth={s.width + 8} pathLength={1} strokeDasharray="1 1" className={s.animate ? "motion-safe:animate-route-draw" : undefined} />
        </mask>
        <g mask={`url(#${mask})`}>
          <path {...common} stroke="#fff" strokeOpacity={0.9} strokeWidth={s.width + 3} strokeDasharray={s.dashed ? `${s.width * 2} ${s.width * 2}` : undefined} />
          <path {...common} stroke={color} strokeWidth={s.width} strokeDasharray={s.dashed ? `${s.width * 2} ${s.width * 2}` : undefined} />
        </g>
        <circle cx={line[0].x} cy={line[0].y} r={s.width + 2} fill={color} stroke="#fff" strokeWidth={2} />
      </svg>
      {text && (
        <span className="absolute -translate-1/2 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white shadow-panel ring-2 ring-white tabular-nums" style={{ left: mid.x, top: mid.y, background: color }}>
          {text}
        </span>
      )}
    </div>
  );
}
