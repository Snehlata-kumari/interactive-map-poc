"use client";

import { createElement, useEffect, useState } from "react";

/** A 3D model (.glb / .gltf): drag to turn, pinch or scroll to zoom. Drawn by
 *  Google's <model-viewer> web component (three.js), loaded only when a model
 *  is first opened. */
export function ModelView({ src, label }: { src: string; label: string }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    import("@google/model-viewer").then(() => live && setReady(true), () => live && setFailed(true));
    return () => { live = false; };
  }, []);
  if (failed) return <p className="grid size-full place-items-center text-sm text-white">{label}: the 3D viewer could not load</p>;
  if (!ready) return <p className="grid size-full place-items-center text-sm text-white/70">Loading 3D model…</p>;
  // A custom element: created with createElement so its kebab-case attributes pass through as they are.
  return createElement("model-viewer", {
    src, alt: label, "camera-controls": "", "auto-rotate": "", "auto-rotate-delay": "2000", "rotation-per-second": "12deg",
    "shadow-intensity": "1", exposure: "1.05", "environment-image": "neutral", "camera-orbit": "200deg 50deg 85%", // from the façade side, looking in
    "interaction-prompt": "none", "touch-action": "none", "data-no-pan": "",
    style: { width: "100%", height: "100%", background: "#1c1c1c" },
  });
}
