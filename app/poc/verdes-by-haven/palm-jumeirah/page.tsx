import type { Metadata } from "next";
import { PalmView } from "@/components/dubai/palm-view";

export const metadata: Metadata = {
  title: "Palm Jumeirah · Dubai",
  description: "Explore Palm Jumeirah from above, then select Dubai Marina to view its buildings and flats or take a guided drone tour.",
};

export default function PalmJumeirahPage() {
  return <PalmView />;
}
