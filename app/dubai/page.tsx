import type { Metadata } from "next";
import { UaeMap } from "@/components/dubai/uae-map";

export const metadata: Metadata = {
  title: "Dubai Explorer · United Arab Emirates",
  description: "Explore Dubai and Palm Jumeirah from a satellite map down to a living aerial view.",
};

export default function DubaiPage() {
  return <UaeMap />;
}
