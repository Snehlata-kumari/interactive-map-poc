"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";

/** How often an open preview asks whether the project was saved again (ms). */
const EVERY = 4000;

/** The banner of /preview, which loads the project again when it is saved in
 *  the editor. Asks only while the tab is visible; the open scene stays. */
export function PreviewLive({ id, note }: { id: string; note?: string }) {
  const router = useRouter();
  const [updating, start] = useTransition();
  // Compared with the last answer only, the first being what the page has just loaded.
  const shown = useRef<string>(undefined);

  useEffect(() => {
    let asking = false;
    const check = async () => {
      if (asking || document.hidden) return;
      asking = true;
      try {
        const res = await fetch(`/preview-version/${encodeURIComponent(id)}`, { cache: "no-store" });
        const now = res.ok ? ((await res.json()) as { version?: string }).version : undefined;
        if (now && shown.current && now !== shown.current) start(() => router.refresh());
        shown.current = now ?? shown.current;
      } catch {
        // Offline for a moment: the next check tries again.
      } finally {
        asking = false;
      }
    };
    void check();
    const timer = setInterval(check, EVERY);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [id, router]);

  return (
    <p role="status" className="pointer-events-none fixed bottom-2 left-2 z-50 max-w-[calc(100%-5rem)] truncate rounded-full bg-black/70 px-3 py-1 text-xs whitespace-nowrap text-white">
      {updating ? "Updating…" : "Live from the editor · updates when you save"}
      {note}
    </p>
  );
}
