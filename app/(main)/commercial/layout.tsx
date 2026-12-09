import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
// Child routes (compare, [brand]/[model]) declare their own metadata and canonical.
export const metadata: Metadata = buildMetadata({
  title: "Commercial Vehicles in India — Trucks, Mini Trucks, Buses & Vans",
  description: "Explore commercial vehicles in India — trucks, mini trucks, buses, vans and construction vehicles. Compare prices and specs and find a dealer.",
  keywords: "commercial vehicles, trucks, mini trucks, buses, vans, commercial vehicle price india",
  canonicalPath: "/commercial",
});

export default function CommercialLayout({ children }: { children: React.ReactNode }) {
  return children;
}
