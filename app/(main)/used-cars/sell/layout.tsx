import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Sell Your Used Car",
  description: "Sell your used car: enter your car's details, get a price estimate and connect with buyers and dealers.",
  keywords: "sell used car, sell my car, sell second hand car, car price estimate",
  canonicalPath: "/used-cars/sell",
});

export default function SellCarLayout({ children }: { children: React.ReactNode }) {
  return children;
}
