"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type JSX, type ReactNode } from "react";
import { formatValue } from "@/lib/project";
import type { ResolvedUi } from "@/contract/ui.ts";
import type { Info, Media, Project } from "@/lib/schema";
import { Button, Chip, IconButton, PANEL, cx } from "../ui";
import { CloseIcon, CubeIcon, FileIcon, GalleryIcon, PlanIcon, PlayIcon, TourIcon } from "../ui/icons";

const MEDIA_ICON: Record<Media["type"], () => JSX.Element> = { tour: TourIcon, image: PlanIcon, video: PlayIcon, pdf: FileIcon, model: CubeIcon };

export interface CardContent {
  title: string;
  info?: Info;
  categories?: Record<string, string>;
  values?: Record<string, number>;
  /** Label of the button that zooms into the scene / opens the URL (onAction). */
  action?: string;
  /** A marker's icon and colour: the card's header when it has no `info.image`. */
  icon?: string;
  color?: string;
}

/** The card's category chips (type, status…) with their colours. */
export function cardChips(project: Project, { categories = {} }: CardContent) {
  return Object.entries(categories).flatMap(([cat, v]) => {
    const option = project.categories?.[cat]?.options.find((o) => o.value === v);
    return option ? [{ key: cat, label: option.label, color: option.color }] : [];
  });
}

/** The card's label/value rows: its values (formatted), then `info.rows`. */
export function cardRows(project: Project, { info, values = {} }: CardContent) {
  return [
    ...Object.entries(values).flatMap(([id, v]) => {
      const field = project.values?.[id];
      return field ? [{ label: field.label, value: formatValue(v, field) }] : [];
    }),
    ...(info?.rows ?? []),
  ];
}

/** Where the card sits on desktop, by project.ui.detailPanel (mode, side). */
const PLACE = {
  panel: { right: "sm:end-16 sm:top-20 sm:bottom-auto", left: "sm:start-16 sm:top-20 sm:bottom-auto" },
  drawer: { right: "sm:end-0 sm:top-16 sm:bottom-0 sm:max-h-none sm:rounded-e-none", left: "sm:start-0 sm:top-16 sm:bottom-0 sm:max-h-none sm:rounded-s-none" },
};

/** Details card: a side panel (or drawer) on desktop, a bottom sheet on mobile.
 *  Non-modal dialog — takes focus on open, Esc closes, map stays usable. */
export function InfoCard({ project, content, layout, onClose, onAction, onMedia, onDetails, route }: {
  project: Project;
  content: CardContent;
  layout: ResolvedUi["detailPanel"];
  onClose: () => void;
  onAction: () => void;
  /** Open `info.media[i]` in the media viewer. */
  onMedia: (i: number) => void;
  /** Open the full details page (shown when the item has photos or amenities). */
  onDetails?: () => void;
  /** The way there (RouteInfo). */
  route?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { title, info, action } = content;
  // Focus once per opened item (not on every re-render).
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [title]);
  useEffect(() => {
    // A modal on top (media viewer) takes Esc first.
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector('[aria-modal="true"]') && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const chips = cardChips(project, content);
  const rows = cardRows(project, content);
  // "Enter VR · Kitchen", "Enter VR · Bedroom"…: one button (opening on the `start` room); the rooms are chips in the viewer.
  const media = info?.media ?? [];
  const group = (m: (typeof media)[number]) => m.label?.split(" · ")[0] ?? m.type;
  const mediaButtons = media.flatMap((m, i) => {
    const label = group(m);
    if (media.findIndex((o) => group(o) === label) !== i) return [];
    const start = media.findIndex((o) => o.start && group(o) === label);
    return [{ i: start < 0 ? i : start, label, Icon: MEDIA_ICON[m.type] }];
  });

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      style={layout.width ? ({ "--card-width": `${layout.width}px` } as CSSProperties) : undefined}
      className={cx(PANEL, "absolute inset-x-2 bottom-2 z-20 flex max-h-[70dvh] flex-col overflow-hidden outline-none sm:inset-x-auto", PLACE[layout.mode][layout.position], layout.width ? "sm:w-(--card-width)" : "sm:w-80")}
    >
      {/* The rounded box clips; this inner box scrolls, so the scrollbar keeps inside its corners. */}
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        {info?.image ? (
          <div className="relative aspect-video overflow-hidden rounded-t-panel bg-surface-muted">
            <Image src={info.image} alt="" fill sizes="(min-width: 640px) 320px, 100vw" className="object-cover" />
          </div>
        ) : content.icon && (
          <div className="grid h-24 place-items-center rounded-t-panel" style={{ background: content.color ?? "var(--color-brand)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG glyph */}
            <img src={content.icon} alt="" className="size-12 drop-shadow" />
          </div>
        )}
        <div className="space-y-3 p-4">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <h2 className="text-base font-semibold">{info?.title ?? title}</h2>
              {(info?.subtitle || info?.tag) && (
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
                  {info.subtitle}
                  {info.tag && <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand">{info.tag}</span>}
                </p>
              )}
            </div>
            <IconButton label="Close" variant="ghost" onClick={onClose}><CloseIcon /></IconButton>
          </div>
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{chips.map((c) => <Chip key={c.key} color={c.color}>{c.label}</Chip>)}</div>
          )}
          {info?.description && (
            <div className="space-y-1">
              {(info.image || content.icon) && <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">About</h3>}
              <p className="text-sm leading-relaxed">{info.description}</p>
            </div>
          )}
          {rows.length > 0 && (
            <dl className="divide-y divide-line text-sm">
              {rows.map((r) => (
                <div key={r.label} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-ink-muted">{r.label}</dt>
                  <dd className="text-end font-medium">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {route}
          {/* Media buttons ("Enter VR", "Unit plan"…) and the action ("Explore Plan") share one row, equal width. */}
          {(mediaButtons.length > 0 || action) && (
            <div className={cx("grid gap-2", mediaButtons.length + (action ? 1 : 0) > 1 && "grid-cols-2")}>
              {mediaButtons.map(({ i, label, Icon }) => (
                <Button key={i} data-i={i} onClick={(e) => onMedia(Number(e.currentTarget.dataset.i))}><Icon /> {label}</Button>
              ))}
              {action && <Button variant="primary" onClick={onAction}>{action}</Button>}
            </div>
          )}
          <div className="flex flex-col gap-2 empty:hidden">
            {onDetails && <Button variant="chrome" onClick={onDetails}><GalleryIcon /> View details</Button>}
            {info?.cta && (
              <a href={info.cta.href} target="_blank" rel="noopener noreferrer" className="text-center text-sm font-medium text-brand underline-offset-2 hover:underline">
                {info.cta.label}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
