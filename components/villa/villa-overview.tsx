"use client";

import Image from "next/image";
import type { Project, VillaDetails } from "@/lib/schema";
import { FileIcon, PlanIcon, TourIcon } from "../ui/icons";

/** Small uppercase label above a heading or a block. */
export const EYEBROW = "text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase";

const OUTLINE = "inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[13px] font-medium hover:bg-surface-muted";
const number = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** The details' Overview (Al Metlaa's villa page): the photo with its status,
 *  the plot and headline numbers, buttons to the plan and cutsheet, then
 *  specifications and location. */
export function VillaOverview({ project, details, onPlan, onCutsheet, onVr }: {
  project: Project;
  details: VillaDetails;
  onPlan?: () => void;
  onCutsheet?: () => void;
  onVr?: () => void;
}) {
  const unit = details.kind === "unit";
  const status = details.status ? project.categories?.status?.options.find((o) => o.value === details.status) : undefined;
  return (
    <article className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8 sm:px-10 sm:pt-10">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10">
        <figure className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-surface-muted ring-1 ring-line">
          <Image src={details.image} alt={details.title} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" priority />
          {status && (
            <figcaption className="absolute start-4 top-4 flex items-center gap-2 rounded-full bg-surface/90 px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur">
              <span className="size-2 rounded-full" style={{ background: status.color }} />
              {status.label}
            </figcaption>
          )}
        </figure>

        <div className="flex min-w-0 flex-col">
          <p className={EYEBROW}>{unit ? "Unit details" : "Plot details"}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{details.title}</h2>
          {!!details.subtitle?.length && <p className="mt-2 text-[15px] text-ink-muted">{details.subtitle.join("  ·  ")}</p>}
          {!!details.stats?.length && (
            <dl className="mt-6 grid grid-cols-2 gap-3">
              {details.stats.map((s) => (
                <div key={s.label} className="rounded-2xl border border-line bg-surface-muted/60 px-4 py-3.5">
                  <dt className="text-xs font-medium text-ink-muted">{s.label}</dt>
                  <dd className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-semibold tracking-tight tabular-nums">{number(s.value)}</span>
                    {s.unit && <span className="text-xs font-medium text-ink-muted">{s.unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-auto lg:pt-6">
            {onPlan && (
              <button type="button" onClick={onPlan} className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-white hover:brightness-125">
                <PlanIcon /> Floor Plan
              </button>
            )}
            {onVr && (
              <button type="button" onClick={onVr} className={OUTLINE}>
                <TourIcon /> Explore VR
              </button>
            )}
            {unit && details.cutsheet ? (
              <a href={details.cutsheet} target="_blank" rel="noopener noreferrer" className={OUTLINE}>
                <FileIcon /> Download Cutsheet<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : onCutsheet && (
              <button type="button" onClick={onCutsheet} className={OUTLINE}>
                <FileIcon /> View cutsheet
              </button>
            )}
          </div>
        </div>
      </div>

      {(!!details.specs?.length || !!details.location?.length) && (
        <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-2">
          {!!details.specs?.length && <Facts title="Specifications" rows={details.specs} />}
          {!!details.location?.length && <Facts title="Location" rows={details.location} />}
        </div>
      )}
    </article>
  );
}

function Facts({ title, rows }: { title: string; rows: { label: string; value: string }[] }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
      <h3 className={EYEBROW}>{title}</h3>
      <dl className="mt-3 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-6 py-2.5">
            <dt className="text-sm text-ink-muted">{r.label}</dt>
            <dd className="text-end text-sm font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
