"use client";

import Image from "next/image";
import { useState } from "react";
import type { Media } from "@/lib/schema";
import { FileIcon } from "../ui/icons";
import { ModelView } from "./model-view";
import { Pano, type PanoLink } from "./pano";

/** One media item filling its box: photo, video, 360° tour (with doorways
 *  `links` to walk to: `onLink(i)`), 3D model or PDF link. */
export function MediaFrame({ item, sizes, links, onLink }: { item: Media; sizes: string; links?: PanoLink[]; onLink?: (i: number) => void }) {
  const label = item.label ?? item.type;
  if (item.type === "tour")
    return /^https?:/.test(item.src) ? (
      <iframe src={item.src} title={label} allow="fullscreen; xr-spatial-tracking; gyroscope; accelerometer" className="size-full border-0" />
    ) : (
      <Pano src={item.src} label={label} yaw={item.yaw} links={links} onLink={onLink} />
    );
  if (item.type === "model") return <ModelView src={item.src} label={label} />;
  if (item.type === "video") return <Video item={item} label={label} sizes={sizes} />;
  if (item.type === "pdf")
    return (
      <a href={item.src} target="_blank" rel="noopener noreferrer" className="flex size-full flex-col items-center justify-center gap-2 text-white underline-offset-2 hover:underline">
        <FileIcon /> Open {label} (PDF)
      </a>
    );
  return <Image src={item.src} alt={label} fill sizes={sizes} className="object-contain" />;
}

/** A video, or its poster with a note while the file isn't supplied yet. */
function Video({ item, label, sizes }: { item: Media; label: string; sizes: string }) {
  const [missing, setMissing] = useState(false);
  if (missing)
    return (
      <div className="relative size-full">
        {item.poster && <Image src={item.poster} alt="" fill sizes={sizes} className="object-contain opacity-60" />}
        <p className="absolute inset-x-0 bottom-6 text-center text-sm text-white">{label}: video to be supplied</p>
      </div>
    );
  return <video src={item.src} poster={item.poster} controls playsInline aria-label={label} onError={() => setMissing(true)} className="size-full object-contain" />;
}
