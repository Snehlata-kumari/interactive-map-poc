"use client";

import Image from "next/image";
import { useState, type ComponentType, type MouseEvent } from "react";
import { cx } from "../ui";
import { CloseIcon, NextIcon, PrevIcon } from "../ui/icons";

export type VillaView = "overview" | "plan" | "cutsheet" | "vr" | "interior" | "gallery";

export interface VillaSection {
  key: VillaView;
  title: string;
  hint: string;
  Icon: ComponentType;
  thumb?: string;
}

/** Dark glass, like Al Metlaa's floating menu. */
const GLASS = "border border-white/15 bg-ink/80 text-white shadow-panel backdrop-blur-xl";

/** The villa details' side menu (Al Metlaa style): an icon rail on the end
 *  edge (a bar along the bottom on phones); its toggle opens the full menu
 *  beside it, a card per section with a thumbnail and a hint. Picking one
 *  switches the page and folds the menu away. */
export function VillaNav({ title, subtitle, sections, view, onView }: {
  title: string;
  subtitle: string[];
  sections: VillaSection[];
  view: VillaView;
  onView: (view: VillaView) => void;
}) {
  const [open, setOpen] = useState(false);
  const pick = (e: MouseEvent<HTMLElement>) => {
    setOpen(false);
    onView(e.currentTarget.dataset.key as VillaView);
  };
  return (
    <nav aria-label="Villa details" className="fixed start-3 end-3 bottom-3 z-50 flex flex-col-reverse items-stretch gap-2 sm:start-auto sm:end-4 sm:top-20 sm:bottom-auto sm:flex-row sm:items-start">
      <div
        id="villa-menu"
        inert={!open}
        className={cx(
          "overflow-hidden rounded-[22px] transition-[width,max-height,opacity] duration-300 motion-reduce:transition-none",
          GLASS,
          open ? "max-h-[62vh] opacity-100 sm:w-[340px]" : "pointer-events-none max-h-0 border-transparent opacity-0 sm:w-0",
        )}
      >
        <div className="flex max-h-[62vh] w-full flex-col sm:max-h-[calc(100vh-8rem)] sm:w-[340px]">
          <header className="space-y-1 px-5 pt-5 pb-4">
            <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle.length > 0 && <p className="text-[13px] text-white/75">{subtitle.join("  ·  ")}</p>}
          </header>
          <div className="mx-5 h-px shrink-0 bg-white/10" />
          <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 [scrollbar-width:thin]">
            {sections.map((s) => (
              <li key={s.key}>
                <button type="button" data-key={s.key} onClick={pick} aria-current={s.key === view || undefined} className={cx("group flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-white/5 p-2.5 text-start hover:bg-white/10", s.key === view && "ring-1 ring-white/60")}>
                  <span className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10">
                    {s.thumb ? <Image src={s.thumb} alt="" fill sizes="80px" className="object-cover transition-transform duration-500 group-hover:scale-110" /> : <s.Icon />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{s.title}</span>
                    <span className="block text-xs leading-snug text-white/70">{s.hint}</span>
                  </span>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/20 text-white/70 group-hover:text-white"><NextIcon /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={cx("flex shrink-0 items-center gap-1 rounded-[22px] p-1.5 sm:w-[76px] sm:flex-col sm:py-2.5", GLASS)}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="villa-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white sm:mb-1"
        >
          {open ? <CloseIcon /> : <span className="max-sm:rotate-90"><PrevIcon /></span>}
        </button>
        <div className="flex min-w-0 flex-1 items-center justify-around gap-1 sm:w-full sm:flex-col sm:items-stretch">
          {sections.map((s) => (
            <button
              key={s.key}
              type="button"
              data-key={s.key}
              onClick={pick}
              aria-pressed={s.key === view}
              className={cx(
                "flex w-full min-w-0 cursor-pointer flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] leading-tight font-medium transition-colors",
                s.key === view ? "bg-surface text-ink shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white",
              )}
            >
              <s.Icon />
              <span className="line-clamp-2 w-full text-center break-words max-sm:sr-only">{s.title}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
