"use client";

import { distanceText, routeSettings, timeText, TRAVEL_MODES } from "@/contract/routes.ts";
import type { Route, RouteSettings } from "@/lib/schema";
import { cx } from "../ui";

export interface RouteChoice {
  /** The route drawn on the map. */
  route: Route;
  /** Every way between the same two places (by car, on foot). */
  ways: Route[];
  /** The places visitors can start from. */
  origins: { id: string; label: string }[];
  onOrigin: (id: string) => void;
  onWay: (id: string) => void;
}

/** The card's route section: where from, by what, how long and how far (project.routes says which show). */
export function RouteInfo({ choice, settings }: { choice: RouteChoice; settings?: RouteSettings }) {
  const { route, ways, origins, onOrigin, onWay } = choice;
  const s = routeSettings(settings);
  const facts = [
    s.showTime && route.minutes !== undefined && ["Time", timeText(route.minutes)],
    s.showDistance && route.distance !== undefined && ["Distance", distanceText(route.distance, s.unit)],
  ].filter((f): f is [string, string] => !!f);
  return (
    <section aria-label="Route" className="space-y-2 rounded-control bg-surface-muted p-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: route.color ?? s.color }} aria-hidden />
        <span className="shrink-0 text-ink-muted">From</span>
        {origins.length > 1 ? (
          <select aria-label="Start of the route" value={route.from} onChange={(e) => onOrigin(e.currentTarget.value)} className="min-w-0 flex-1 rounded-control border border-line bg-surface px-2 py-1 font-medium">
            {origins.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        ) : (
          <span className="min-w-0 flex-1 truncate font-medium">{origins[0]?.label}</span>
        )}
      </div>
      {ways.length > 1 ? (
        <div role="radiogroup" aria-label="Way to travel" className="flex flex-wrap gap-1">
          {ways.map((w, i) => (
            <button
              key={w.id} type="button" role="radio" aria-checked={w.id === route.id} onClick={() => onWay(w.id)}
              className={cx("h-7 rounded-full px-3 text-xs font-semibold", w.id === route.id ? "bg-brand text-white" : "bg-surface hover:bg-line")}
            >
              {w.mode ? TRAVEL_MODES[w.mode] : `Route ${i + 1}`}
            </button>
          ))}
        </div>
      ) : route.mode && <p className="text-xs text-ink-muted">{TRAVEL_MODES[route.mode]}</p>}
      {facts.length > 0 && (
        <dl className="flex gap-6">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
