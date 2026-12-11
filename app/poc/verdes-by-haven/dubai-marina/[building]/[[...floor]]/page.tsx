import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApartmentView } from "@/components/dubai/apartment/apartment-view";
import { parseApartmentPath } from "@/components/dubai/apartment/route";
import { buildingById } from "@/components/dubai/marina/buildings";

type Props = { params: Promise<{ building: string; floor?: string[] }> };

/**
 * The tower and one URL per floor (/floor-<n>) are prerendered. Deeper URLs are rendered on
 * request: /floor-<n>/apartment-<number> (floor plan), …/vr (home tour) and …/plot[/<room>].
 */
export const dynamicParams = true;
export function generateStaticParams({
  params,
}: {
  params: { building: string };
}) {
  const floors = buildingById(params.building)?.floors ?? 0;
  return [
    { floor: [] },
    ...Array.from({ length: floors }, (_, i) => ({
      floor: [`floor-${i + 1}`],
    })),
  ];
}

async function resolve(params: Props["params"]) {
  const { building: id, floor: segments } = await params;
  const building = buildingById(id);
  return (
    building && {
      building,
      path: segments?.length
        ? parseApartmentPath(segments, building)
        : undefined,
    }
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await resolve(params);
  if (!found?.path)
    return found
      ? {
          title: `${found.building.name} · Dubai Marina`,
          description: `${found.building.name}, Dubai Marina: select a floor to see its apartments.`,
        }
      : {};
  const { building, path } = found;
  if (!path.unit)
    return {
      title: `Floor ${path.floor} · ${building.name} · Dubai Marina`,
      description: `Apartments on floor ${path.floor} of ${building.name}, Dubai Marina.`,
    };
  const what = { plan: "Floor plan", vr: "Home tour", plot: "Room Gallery" }[
    path.mode
  ];
  return {
    title: `${what} · Apartment ${path.unit.number} · ${building.name}`,
    description: `${path.unit.type} apartment ${path.unit.number} in ${building.name}, Dubai Marina.`,
  };
}

/** The tower scene is drawn by the layout; this page adds the apartment over it, if any. */
export default async function FloorPage({ params }: Props) {
  const found = await resolve(params);
  if (!found) notFound();
  const { building, path } = found;
  if (path === null) notFound();
  if (!path?.unit) return null;
  return (
    <ApartmentView
      buildingId={building.id}
      floor={path.floor}
      unitNumber={path.unit.number}
      mode={path.mode}
      room={path.room}
    />
  );
}
