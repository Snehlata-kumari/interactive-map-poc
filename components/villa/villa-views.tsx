"use client";

import Image from "next/image";
import { cx } from "../ui";
import { EYEBROW } from "./villa-overview";

/** Floor plan: the plan image (opens full screen), and the clickable plan scene. */
export function PlanView({ src, title, onOpen, onScene }: { src: string; title: string; onOpen: () => void; onScene?: () => void }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col gap-4 px-5 pt-6 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={EYEBROW}>Floor plan</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
        </div>
        {onScene && (
          <button type="button" onClick={onScene} className="cursor-pointer rounded-full bg-ink px-5 py-2.5 text-[13px] font-medium text-white hover:brightness-125">
            Explore the plan
          </button>
        )}
      </div>
      <button type="button" onClick={onOpen} aria-label="Open the floor plan full screen" className="relative min-h-[60vh] flex-1 cursor-zoom-in overflow-hidden rounded-3xl bg-surface ring-1 ring-line">
        <Image src={src} alt={title} fill sizes="(min-width: 1200px) 1100px, 100vw" className="object-contain p-2" />
      </button>
    </div>
  );
}

/** Cutsheet: the PDF in the page (the browser's own viewer), and a link to it. */
export function PdfView({ src, title }: { src: string; title: string }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col gap-4 px-5 pt-6 sm:px-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={EYEBROW}>Cutsheet</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
        </div>
        <a href={src} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line bg-surface px-5 py-2.5 text-[13px] font-medium hover:bg-surface-muted">
          Open PDF<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
      <iframe src={src} title={title} className="min-h-[70vh] w-full flex-1 rounded-3xl bg-surface ring-1 ring-line" />
    </div>
  );
}

/** Interior / Gallery: the photos as a mosaic, groups of four (one large, three
 *  smaller); each opens the full-screen viewer. */
export function MosaicView({ label, title, images, onOpen }: { label: string; title: string; images: string[]; onOpen: (i: number) => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-8 sm:px-10">
      <p className={EYEBROW}>{label}</p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h2>
      {images.length ? (
        <ul className="mt-6 grid auto-rows-[180px] grid-cols-2 gap-3 md:grid-cols-4">
          {images.map((src, i) => (
            <li key={src} className={cx(i % 4 === 0 && "col-span-2 row-span-2")}>
              <button type="button" data-i={i} onClick={(e) => onOpen(Number(e.currentTarget.dataset.i))} aria-label={`${label} photo ${i + 1}`} className="group relative size-full cursor-zoom-in overflow-hidden rounded-2xl bg-surface-muted">
                <Image src={src} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-ink-muted">No photos yet.</p>
      )}
    </div>
  );
}
