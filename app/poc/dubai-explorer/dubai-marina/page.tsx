import type { Metadata } from "next";
import { MarinaView } from "@/components/dubai/marina/marina-view";

export const metadata: Metadata = {
  title: "Dubai Marina · Dubai",
  description: "Dubai Marina towers from The View. Select a building to step inside.",
};

export default function DubaiMarinaPage() {
  return <MarinaView />;
}
