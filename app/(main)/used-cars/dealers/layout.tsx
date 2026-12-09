import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Used Car Dealers Near You",
  description: "Find used car dealers near you, view their address, timings and contact details, and get directions.",
  keywords: "used car dealers, second hand car dealers near me, pre-owned car showroom",
  canonicalPath: "/used-cars/dealers",
});
// No real listings yet: keep this placeholder out of search results.
metadata.robots = { index: false, follow: true };

export default function UsedCarDealersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
