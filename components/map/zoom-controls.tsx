"use client";

import { IconButton } from "../ui";
import { MinusIcon, PlusIcon, ResetIcon } from "../ui/icons";
import { useStage } from "./map-stage";

/** Zoom in / out / reset; the parent places it (bottom-end toolbar). */
export function ZoomControls() {
  const { zoomBy, reset, view } = useStage();
  return (
    <>
      <IconButton label="Zoom in" onClick={() => zoomBy(1.4)}><PlusIcon /></IconButton>
      <IconButton label="Zoom out" onClick={() => zoomBy(1 / 1.4)} disabled={view.scale <= 1}><MinusIcon /></IconButton>
      <IconButton label="Reset view" onClick={reset} disabled={view.scale <= 1}><ResetIcon /></IconButton>
    </>
  );
}
