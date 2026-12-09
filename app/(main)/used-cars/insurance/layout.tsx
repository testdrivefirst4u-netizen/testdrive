import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Used Car Insurance — Compare Quotes",
  description: "Compare insurance quotes for your used car, including comprehensive and third-party cover and add-ons, and choose a plan.",
  keywords: "used car insurance, second hand car insurance, car insurance quote",
  canonicalPath: "/used-cars/insurance",
});

export default function UsedCarInsuranceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
