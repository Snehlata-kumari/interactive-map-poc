"use client";

import { useMemo, useSyncExternalStore } from "react";
import { resolveUi, type ResolvedUi } from "@/contract/ui.ts";
import type { Ui } from "@/lib/schema";

const PHONE = "(max-width: 767.98px)";
const subscribe = (onChange: () => void) => {
  const query = matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** The project's layout (project.ui) for this screen, plus both sizes'
 *  (`desktop`, `phone`) for starting states and md: classes. */
export function useUi(ui: Ui | undefined): ResolvedUi & { desktop: ResolvedUi; phone: ResolvedUi } {
  const isPhone = useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches, () => false);
  return useMemo(() => {
    const { desktop, mobile } = resolveUi(ui);
    return { ...(isPhone ? mobile : desktop), desktop, phone: mobile };
  }, [ui, isPhone]);
}
