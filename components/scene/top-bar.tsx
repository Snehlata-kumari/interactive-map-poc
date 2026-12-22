"use client";

import Link from "next/link";
import { Fragment } from "react";
import { chainPath } from "@/lib/project";
import type { Project, Scene } from "@/lib/schema";
import { useProject, withBase } from "../project-provider";
import { PANEL, cx } from "../ui";
import { BackIcon, ChevronIcon } from "../ui/icons";

const BACK = "pointer-events-auto grid size-9 place-items-center rounded-control hover:bg-surface-muted";

/** A step inside the scene after its own crumb (a unit zoomed into, a VR room); `onClick` returns to it. */
export interface Step { label: string; onClick?: () => void }

/** Back button + breadcrumb along the path the user took (root → this scene),
 *  then any `steps` inside it. With steps, the scene's crumb calls `onScene`
 *  and Back calls `onUp` (one step up) instead of navigating. */
export function TopBar({ project, chain, query = () => "", steps = [], trail = true, onScene, onUp }: {
  project: Project;
  chain: Scene[];
  /** What a crumb's URL keeps after its path (the unit a page is about). */
  query?: (chain: Scene[]) => string;
  steps?: Step[];
  /** `false` (project.ui): only the Back button. */
  trail?: boolean;
  onScene?: () => void;
  onUp?: () => void;
}) {
  const scene = chain.at(-1);
  const parent = chain.at(-2);
  const inside = steps.length > 0;
  /** URL of the i-th step: the path up to it. */
  const { base } = useProject();
  const pathTo = (i: number) => withBase(base, chainPath(project, chain.slice(0, i + 1))) + query(chain.slice(0, i + 1));
  const crumb = "text-ink-muted hover:text-ink";
  return (
    <div className="pointer-events-none absolute start-4 top-4 z-10 flex max-w-[calc(100%-10rem)] items-center gap-2 md:max-w-[calc(100%-5rem)]">
      {inside && onUp ? (
        <button type="button" onClick={onUp} aria-label={`Back to ${steps.at(-2)?.label ?? scene?.title}`} className={cx(PANEL, BACK)}><BackIcon /></button>
      ) : parent && (
        <Link href={pathTo(chain.length - 2)} aria-label={`Back to ${parent.title}`} className={cx(PANEL, BACK)}>
          <BackIcon />
        </Link>
      )}
      {trail && <nav aria-label="Breadcrumb" className={cx(PANEL, "pointer-events-auto min-w-0 rounded-control px-3 py-2 text-sm")}>
        <ol className="flex min-w-0 items-center gap-1.5">
          {chain.map((s, i) => (
            <Fragment key={s.id}>
              {/* On a phone only the current step shows; Back covers the rest. */}
              {i > 0 && <li aria-hidden className="hidden text-ink-muted sm:block"><ChevronIcon /></li>}
              <li className={s === scene && !inside ? "min-w-0 truncate" : "hidden shrink-0 sm:block"}>
                {s === scene && inside ? (
                  <button type="button" onClick={onScene} className={crumb}>{s.title}</button>
                ) : s === scene ? (
                  <span aria-current="page" className="font-semibold">{s.title}</span>
                ) : (
                  <Link href={pathTo(i)} className={crumb}>{s.title}</Link>
                )}
              </li>
            </Fragment>
          ))}
          {steps.map((st, i) => (
            <Fragment key={st.label}>
              <li aria-hidden className="hidden text-ink-muted sm:block"><ChevronIcon /></li>
              {i === steps.length - 1 ? (
                <li className="min-w-0 truncate"><span aria-current="page" className="font-semibold">{st.label}</span></li>
              ) : (
                <li className="hidden shrink-0 sm:block"><button type="button" onClick={st.onClick} className={crumb}>{st.label}</button></li>
              )}
            </Fragment>
          ))}
        </ol>
      </nav>}
    </div>
  );
}
