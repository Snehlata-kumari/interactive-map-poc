import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { BuildingView } from "@/components/dubai/building/building-view";
import { BUILDINGS, buildingById } from "@/components/dubai/marina/buildings";

type Props = { children: ReactNode; params: Promise<{ building: string }> };

/** One URL per tower, all prerendered; unknown towers 404 below. */
export function generateStaticParams() {
  return BUILDINGS.map((b) => ({ building: b.id }));
}

/** The scene lives in the layout, so moving between floors (child URLs) keeps the photo and zoom. */
export default async function BuildingLayout({ children, params }: Props) {
  if (!buildingById((await params).building)) notFound();
  return <><BuildingView />{children}</>;
}
