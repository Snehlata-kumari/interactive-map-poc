"use client";

import { PocSwitcher } from "../poc/poc-switcher";
import { GLASS } from "./routes";

/** The POC switcher (other POCs, All POCs) in the Dubai pages' dark glass. */
export function PocMenu() {
  // The headers it sits in are pointer-events-none: the whole menu opts back in.
  return (
    <div className="pointer-events-auto">
      <PocSwitcher current="verdes-by-haven" triggerClassName={`px-4 py-2.5 text-sm font-medium ${GLASS}`} />
    </div>
  );
}
