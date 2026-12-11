"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatValue } from "@/lib/project";
import type { Media, Project } from "@/lib/schema";
import { MediaViewer } from "../media/media-viewer";
import { Button, Chip, PANEL, cx } from "../ui";
import { BackIcon, GalleryIcon } from "../ui/icons";
import { Amenities, DetailsTabs } from "./details-tabs";
import type { CardContent } from "./info-card";
import { DemoBadge, PaymentPlans, enquiryHref } from "./project-parts";

export interface SimilarUnit { id: string; title: string; image?: string; line?: string }

/** A unit's full page (Aldar property-page style): photos, key facts, price
 *  card with Reserve / Enquire, amenities, tour / plans / nearby tabs,
 *  payment plan and similar units. A modal over the map; Esc closes. */
export function DetailsSheet({ project, content, similar, onSelect, onClose }: {
  project: Project;
  content: CardContent;
  similar: SimilarUnit[];
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [photos, setPhotos] = useState<number | null>(null);
  const closePhotos = useCallback(() => setPhotos(null), []);
  const { title, info = {}, categories = {}, values = {} } = content;
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollTo({ top: 0 });
  }, [title]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && photos === null && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose, photos]);

  const gallery: Media[] = (info.gallery ?? []).map((src, i) => ({ type: "image", src, label: `Photo ${i + 1}` }));
  const chips = Object.entries(categories).flatMap(([cat, v]) => {
    const o = project.categories?.[cat]?.options.find((x) => x.value === v);
    return o ? [{ key: cat, label: o.label, color: o.color }] : [];
  });
  const facts = Object.entries(values).flatMap(([id, v]) => {
    const f = project.values?.[id];
    return f ? [{ id, label: f.label, value: formatValue(v, f), price: !!f.prefix }] : [];
  });
  const price = facts.find((f) => f.price);
  const enquire = enquiryHref(project, `Enquiry: ${info.title ?? title}`);

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={info.title ?? title} tabIndex={-1} className="fixed inset-0 z-40 overflow-y-auto bg-surface outline-none">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur">
        <Button variant="ghost" onClick={onClose}><BackIcon /> Back to map</Button>
        <p className="min-w-0 flex-1 truncate text-sm text-ink-muted">{project.name} · {title}</p>
        <DemoBadge project={project} />
      </header>

      <div className="mx-auto max-w-6xl space-y-8 p-4 md:p-8">
        {gallery.length > 0 && (
          <div className="relative grid gap-2 md:grid-cols-3 md:grid-rows-2">
            {gallery.slice(0, 3).map((m, i) => (
              <button key={m.src} type="button" data-i={i} onClick={(e) => setPhotos(Number(e.currentTarget.dataset.i))} aria-label={`Open ${m.label}`} className={cx("relative overflow-hidden rounded-panel bg-surface-muted", i === 0 ? "aspect-video md:col-span-2 md:row-span-2" : "hidden aspect-video md:block")}>
                <Image src={m.src} alt="" fill sizes={i === 0 ? "(min-width: 768px) 66vw, 100vw" : "33vw"} className="object-cover" />
              </button>
            ))}
            <Button className="absolute end-3 bottom-3" onClick={() => setPhotos(0)}><GalleryIcon /> Show all photos</Button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0 space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold">{info.title ?? title}</h1>
              {info.subtitle && <p className="text-sm font-medium text-brand">{info.subtitle}</p>}
              {chips.length > 0 && <div className="flex flex-wrap gap-1.5">{chips.map((c) => <Chip key={c.key} color={c.color}>{c.label}</Chip>)}</div>}
            </div>
            {facts.filter((f) => !f.price).length > 0 && (
              <dl className="flex flex-wrap gap-x-8 gap-y-3">
                {facts.filter((f) => !f.price).map((f) => (
                  <div key={f.id}><dt className="text-xs text-ink-muted">{f.label}</dt><dd className="text-base font-semibold">{f.value}</dd></div>
                ))}
              </dl>
            )}
            {info.description && <p className="leading-relaxed">{info.description}</p>}
            <Amenities ids={info.amenities} labels={project.amenities} />
            <DetailsTabs key={title} media={info.media ?? []} nearby={project.nearby} />
            <PaymentPlans plans={project.paymentPlans} />
          </div>

          <aside className={cx(PANEL, "h-fit space-y-4 p-5 lg:sticky lg:top-20")}>
            {price && <div><p className="text-xs text-ink-muted">{price.label}</p><p className="text-2xl font-semibold">{price.value}</p></div>}
            {!!info.rows?.length && (
              <dl className="divide-y divide-line text-sm">
                {info.rows.map((r) => (
                  <div key={r.label} className="flex justify-between gap-4 py-2"><dt className="text-ink-muted">{r.label}</dt><dd className="text-end font-medium">{r.value}</dd></div>
                ))}
              </dl>
            )}
            <div className="flex flex-col gap-2">
              {info.cta && <a href={info.cta.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center rounded-full bg-brand px-4 text-sm font-semibold text-white hover:brightness-110">{info.cta.label}</a>}
              {enquire && <a href={enquire} className="inline-flex h-10 items-center justify-center rounded-full border border-line px-4 text-sm font-semibold hover:bg-surface-muted">Enquire now</a>}
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Similar units</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((s) => (
                <button key={s.id} type="button" data-id={s.id} onClick={(e) => onSelect(e.currentTarget.dataset.id!)} className="overflow-hidden rounded-panel border border-line text-start hover:shadow-panel">
                  <div className="relative aspect-video bg-surface-muted">{s.image && <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />}</div>
                  <div className="p-3"><p className="text-sm font-semibold">{s.title}</p>{s.line && <p className="text-xs text-ink-muted">{s.line}</p>}</div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
      {photos !== null && <MediaViewer items={gallery} start={photos} title={info.title ?? title} onClose={closePhotos} />}
    </div>
  );
}
