"use client";

import { useCallback, useState } from "react";
import type { Project } from "@/lib/schema";
import { MediaViewer } from "../media/media-viewer";
import { IconButton } from "../ui";
import { ExpandIcon, GalleryIcon, InfoIcon } from "../ui/icons";
import { AboutPanel } from "./about-panel";

/** Project-wide buttons above the zoom controls: about, gallery and
 *  full screen (the sales contact is in the About panel). Each shows only when the project has what it needs. */
export function ProjectTools({ project }: { project: Project }) {
  const [about, setAbout] = useState(false);
  const [gallery, setGallery] = useState(false);
  const closeAbout = useCallback(() => setAbout(false), []);
  const closeGallery = useCallback(() => setGallery(false), []);
  const hasAbout = !!(project.about || project.paymentPlans?.length || project.contact);

  const fullscreen = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});

  return (
    <>
      {hasAbout && <IconButton label="About the project" onClick={() => setAbout((v) => !v)} aria-pressed={about}><InfoIcon /></IconButton>}
      {!!project.gallery?.length && <IconButton label="Gallery" onClick={() => setGallery(true)}><GalleryIcon /></IconButton>}
      <IconButton label="Full screen" onClick={fullscreen}><ExpandIcon /></IconButton>
      {about && <AboutPanel project={project} onClose={closeAbout} />}
      {gallery && project.gallery && <MediaViewer items={project.gallery} title={project.name} onClose={closeGallery} />}
    </>
  );
}
