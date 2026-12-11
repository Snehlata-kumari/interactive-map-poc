import { useSyncExternalStore } from "react";
import type { Viewport } from "./camera";

const subscribe = (onChange: () => void) => {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
};
// A string snapshot: stable between renders until the size really changes.
const snapshot = () => `${window.innerWidth}x${window.innerHeight}`;

/** The window size in CSS px (0 × 0 on the server). */
export function useViewport(): Viewport {
  const [w, h] = useSyncExternalStore(subscribe, snapshot, () => "0x0").split("x").map(Number);
  return { w, h };
}
