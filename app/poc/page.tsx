import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronIcon } from "@/components/ui/icons";
import { POCS } from "@/lib/pocs";

export const metadata: Metadata = { title: "POCs · Interactive map platform" };

/** The showcase POCs side by side; each opens its own map at /poc/<slug>. */
export default function PocIndex() {
  return (
    <main className="min-h-dvh bg-surface-muted">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:py-16">
        <header className="space-y-2">
          <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">Proof of concept</p>
          <h1 className="text-3xl font-semibold">Interactive sales experiences</h1>
          <p className="max-w-2xl text-ink-muted">
            Four projects on one platform and one data format. UAE (Bloom&apos;s Al Metlaa community) is the platform&apos;s first project,
            made in the SVG editor; Lumen Ridge is a fictional project on free stock photos, films and 360° rooms; the other two use
            placeholders and fictional inventory until the stakeholders send their assets and data sheet.
          </p>
        </header>
        <ul className="grid gap-6 md:grid-cols-3">
          {POCS.map((p) => (
            <li key={p.slug} className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-panel">
              <div className="relative aspect-video bg-stage">
                <Image src={p.cover} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <h2 className="text-lg font-semibold">{p.name}</h2>
                  <p className="text-sm text-ink-muted">{p.developer} · {p.location}</p>
                </div>
                <p className="text-sm leading-relaxed">{p.summary}</p>
                <ol className="flex flex-wrap items-center gap-1 text-xs text-ink-muted" aria-label="Levels">
                  {p.flow.map((step, i) => (
                    <li key={step} className="flex items-center gap-1">
                      {i > 0 && <ChevronIcon />}
                      <span className="rounded-full bg-surface-muted px-2 py-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <Link href={`/poc/${p.slug}`} className="inline-flex h-9 items-center rounded-control bg-ink px-4 text-sm font-medium text-white hover:brightness-125">
                    Open POC
                  </Link>
                  {p.reference && (
                    <a href={p.reference} target="_blank" rel="noopener noreferrer" className="text-xs text-ink-muted underline-offset-2 hover:underline">
                      Reference experience ↗
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
