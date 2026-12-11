"use client";

import { useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/schema";
import { cx } from "../ui";
import { CloseIcon, NextIcon, PrevIcon } from "../ui/icons";
import { MediaFrame } from "./media-frame";

/** Full-screen modal for a list of media (gallery, unit plan, video…).
 *  Esc closes, ← → step; focus returns to the opener on close. A unit's VR
 *  has its own view (`TourView`). */
export function MediaViewer({ items, start = 0, title, onClose }: { items: Media[]; start?: number; title?: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  const n = items.length;
  const step = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => opener?.focus();
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && n > 1 && !(e.target as Element).closest("[role=img]")) setI((v) => (v + 1) % n);
      else if (e.key === "ArrowLeft" && n > 1 && !(e.target as Element).closest("[role=img]")) setI((v) => (v - 1 + n) % n);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [n, onClose]);

  const item = items[i];
  if (!item) return null;
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title ?? item.label ?? "Media"} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-black/90 text-white outline-none">
      <div className="flex items-center gap-3 p-3">
        <p className="flex-1 truncate text-sm font-medium">
          {title && <span className="text-white/60">{title} · </span>}
          {item.label}
          {n > 1 && <span className="ms-2 text-white/60 tabular-nums">{i + 1} / {n}</span>}
        </p>
        <button type="button" aria-label="Close" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-white/10"><CloseIcon /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        <MediaFrame key={i} item={item} sizes="100vw" />
        {n > 1 && (
          <>
            <button type="button" aria-label="Previous" onClick={() => step(-1)} className="absolute start-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 hover:bg-black/70"><PrevIcon /></button>
            <button type="button" aria-label="Next" onClick={() => step(1)} className="absolute end-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 hover:bg-black/70"><NextIcon /></button>
          </>
        )}
      </div>
      {n > 1 && (
        <div className="flex justify-center gap-1.5 overflow-x-auto p-3">
          {items.map((m, k) => (
            <button key={k} type="button" data-k={k} onClick={(e) => setI(Number(e.currentTarget.dataset.k))} aria-current={k === i} className={cx("shrink-0 rounded-full px-3 py-1 text-xs", k === i ? "bg-white text-black" : "bg-white/10 hover:bg-white/20")}>
              {m.label?.split(" · ").at(-1) ?? `${k + 1}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
