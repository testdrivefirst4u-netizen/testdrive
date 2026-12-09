import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Used Car Valuation — Check Your Car's Value",
  description: "Get a free estimate of your used car's market value based on make, model, year, kilometres driven and condition.",
  keywords: "car valuation, used car price, check car value, second hand car price",
  canonicalPath: "/used-cars/valuation",
});

export default function CarValuationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
