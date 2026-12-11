"use client";

import { useState } from "react";
import type { Media, Project } from "@/lib/schema";
import { MediaFrame } from "../media/media-frame";
import { Button, SectionTitle, cx } from "../ui";
import { CheckIcon } from "../ui/icons";

const TAB_OF: Record<Media["type"], string> = { tour: "Virtual Tour", image: "Floor Plans", video: "Video", pdf: "Documents", model: "3D Model" };

/** Aldar-style tabs under a unit: Virtual Tour / Floor Plans / Video /
 *  Nearby Places, each with its items (Lower / Upper floor…) to pick from. */
export function DetailsTabs({ media, nearby }: { media: Media[]; nearby?: Project["nearby"] }) {
  const tabs = [...new Set(media.map((m) => TAB_OF[m.type]))];
  if (nearby?.length) tabs.push("Nearby Places");
  const [tab, setTab] = useState(tabs[0]);
  const [pick, setPick] = useState(0);
  if (!tabs.length) return null;
  const items = media.filter((m) => TAB_OF[m.type] === tab);
  const item = items[Math.min(pick, items.length - 1)];

  return (
    <section className="overflow-hidden rounded-panel border border-line">
      <div role="tablist" aria-label="Unit media" className="flex gap-1 overflow-x-auto bg-ink px-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            data-tab={t}
            onClick={(e) => { setTab(e.currentTarget.dataset.tab!); setPick(0); }}
            className={cx("h-11 shrink-0 border-b-2 px-3 text-sm font-medium", t === tab ? "border-brand text-white" : "border-transparent text-white/60 hover:text-white")}
          >
            {t}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab}>
        {tab === "Nearby Places" ? (
          <ul className="grid gap-2 p-4 sm:grid-cols-2">
            {nearby!.map((n) => (
              <li key={n.label} className="flex items-center justify-between gap-3 rounded-control bg-surface-muted px-3 py-2 text-sm">
                <span>{n.label}{n.category && <span className="ms-2 text-xs text-ink-muted">{n.category}</span>}</span>
                {n.distance && <span className="font-medium tabular-nums">{n.distance}</span>}
              </li>
            ))}
          </ul>
        ) : item ? (
          <>
            <div className="relative aspect-video bg-ink">
              <MediaFrame key={`${tab}-${pick}`} item={item} sizes="(min-width: 1024px) 60vw, 100vw" />
            </div>
            {items.length > 1 && (
              <div className="flex flex-wrap gap-2 p-3">
                {items.map((m, i) => (
                  <Button key={i} variant={i === pick ? "primary" : "ghost"} data-i={i} onClick={(e) => setPick(Number(e.currentTarget.dataset.i))}>
                    {m.label ?? `${i + 1}`}
                  </Button>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}

/** The unit's amenities (ids → project labels), first six then "Show all". */
export function Amenities({ ids, labels }: { ids?: string[]; labels?: Record<string, string> }) {
  const [all, setAll] = useState(false);
  const names = (ids ?? []).map((id) => labels?.[id]).filter((v): v is string => !!v);
  if (!names.length) return null;
  const shown = all ? names : names.slice(0, 6);
  return (
    <section className="space-y-2">
      <SectionTitle>Amenities</SectionTitle>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {shown.map((n) => <li key={n} className="flex items-center gap-2"><span className="text-brand"><CheckIcon /></span>{n}</li>)}
      </ul>
      {names.length > 6 && <Button variant="ghost" onClick={() => setAll((v) => !v)}>{all ? "Show fewer amenities" : `Show all ${names.length} amenities`}</Button>}
    </section>
  );
}
