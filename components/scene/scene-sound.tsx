"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { IconButton } from "../ui";
import { SoundOffIcon, SoundOnIcon } from "../ui/icons";

/** Sound on/off for the whole visit: off at first (browsers only allow sound
 *  after a click), then kept from scene to scene. */
let soundOn = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
const setSound = (on: boolean) => { soundOn = on; listeners.forEach((fn) => fn()); };

/** The scene's looping ambient sound and its mute / unmute button. */
export function SceneSound({ src }: { src: string }) {
  const on = useSyncExternalStore(subscribe, () => soundOn, () => false);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    if (on) el.play().catch(() => setSound(false)); // blocked or failed: show it as off
    else el.pause();
  }, [on, src]);

  return (
    <>
      <audio ref={audio} src={src} loop preload="none" />
      <IconButton label={on ? "Mute sound" : "Play sound"} aria-pressed={on} onClick={() => setSound(!on)}>
        {on ? <SoundOnIcon /> : <SoundOffIcon />}
      </IconButton>
    </>
  );
}
