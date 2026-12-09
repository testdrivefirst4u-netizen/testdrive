import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Explore Used Cars for Sale",
  description: "Browse used cars for sale in India and filter by budget, brand, fuel type and city to find the right pre-owned car.",
  keywords: "used cars for sale, second hand cars, pre-owned cars, buy used car",
  canonicalPath: "/used-cars/explore",
});

export default function UsedCarsExploreLayout({ children }: { children: React.ReactNode }) {
  return children;
}
