"use client";

import { useEffect, useRef } from "react";
import type { Project } from "@/lib/schema";
import { IconButton, PANEL, SectionTitle, cx } from "../ui";
import { CloseIcon, FileIcon } from "../ui/icons";
import { ContactLinks, DemoBadge, PaymentPlans } from "./project-parts";

/** Project overview (about, facts, payment plan, brochure, contact): a
 *  non-modal side panel, Esc closes. */
export function AboutPanel({ project, onClose }: { project: Project; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const about = project.about ?? {};
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <div ref={ref} role="dialog" aria-label={`About ${project.name}`} tabIndex={-1} className={cx(PANEL, "fixed inset-x-2 bottom-2 z-30 flex max-h-[80dvh] flex-col overflow-hidden outline-none sm:inset-x-auto sm:end-16 sm:top-20 sm:bottom-auto sm:w-96")}>
      {/* The rounded box clips; this inner box scrolls, so the scrollbar keeps inside its corners. */}
      <div className="min-h-0 overflow-y-auto overscroll-contain">
        <div className="space-y-4 p-5">
          <div className="flex items-start gap-2">
            <div className="flex-1 space-y-1">
              <DemoBadge project={project} />
              <h2 className="text-lg font-semibold">{project.name}</h2>
              {about.tagline && <p className="text-sm text-ink-muted">{about.tagline}</p>}
            </div>
            <IconButton label="Close" variant="ghost" onClick={onClose}><CloseIcon /></IconButton>
          </div>
          {about.description && <p className="text-sm leading-relaxed">{about.description}</p>}
          {(about.developer || about.location || about.facts?.length) && (
            <dl className="divide-y divide-line text-sm">
              {[
                ...(about.developer ? [{ label: "Developer", value: about.developer }] : []),
                ...(about.location ? [{ label: "Location", value: about.location }] : []),
                ...(about.facts ?? []),
              ].map((f) => (
                <div key={f.label} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-ink-muted">{f.label}</dt>
                  <dd className="text-end font-medium">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <PaymentPlans plans={project.paymentPlans} />
          {about.brochure && (
            <a href={about.brochure} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-brand underline-offset-2 hover:underline">
              <FileIcon /> Download brochure
            </a>
          )}
          {project.contact && (
            <section className="space-y-2">
              <SectionTitle>Contact sales</SectionTitle>
              <ContactLinks contact={project.contact} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
