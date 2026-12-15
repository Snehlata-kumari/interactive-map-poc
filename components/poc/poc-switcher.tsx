"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { POCS, getPoc } from "@/lib/pocs";
import { Button, PANEL, cx } from "../ui";
import { CheckIcon, SwitchIcon } from "../ui/icons";

/** "Which POC am I on" + a menu to jump to another one (or the overview). */
export function PocSwitcher({ current, triggerClassName }: {
  current: string;
  /** Draw the trigger with this class instead of the design system's Button (pages with their own look). */
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const poc = getPoc(current);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {triggerClassName ? (
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="true" title="Switch POC" className={cx("flex items-center gap-2 [&_svg]:size-4", triggerClassName)}>
          <SwitchIcon />
          <span className="hidden max-w-40 truncate sm:inline">{poc?.name ?? "POCs"}</span>
        </button>
      ) : (
        <Button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="true" title="Switch POC">
          <SwitchIcon />
          <span className="hidden max-w-40 truncate sm:inline">{poc?.name ?? "POCs"}</span>
        </Button>
      )}
      {open && (
        <nav aria-label="POCs" className={cx(PANEL, "absolute end-0 top-12 z-40 w-72 p-1.5 text-ink")}>
          <p className="px-2.5 pt-1.5 pb-1 text-xs font-semibold tracking-wide text-ink-muted uppercase">Switch POC</p>
          {POCS.map((p) => (
            <Link
              key={p.slug}
              href={`/poc/${p.slug}`}
              onClick={() => setOpen(false)}
              aria-current={p.slug === current ? "page" : undefined}
              className="flex items-center gap-2 rounded-control px-2.5 py-2 hover:bg-surface-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.name}</span>
                <span className="block truncate text-xs text-ink-muted">{p.developer} · {p.location}</span>
              </span>
              {p.slug === current && <span className="text-brand"><CheckIcon /></span>}
            </Link>
          ))}
          <Link href="/poc" onClick={() => setOpen(false)} className="mt-1 block border-t border-line px-2.5 pt-2 pb-1.5 text-sm text-brand hover:underline">
            All POCs
          </Link>
        </nav>
      )}
    </div>
  );
}
