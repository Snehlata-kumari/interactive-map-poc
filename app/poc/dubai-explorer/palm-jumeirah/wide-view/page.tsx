import type { Metadata } from "next";
import { PalmWideView } from "@/components/dubai/wide-view/palm-wide-view";

export const metadata: Metadata = {
  title: "Palm Jumeirah & around · Dubai",
  description: "Palm Jumeirah and the coast around it from the space station. Open Dubai Marina from here.",
};

export default function WideViewPage() {
  return <PalmWideView />;
}
