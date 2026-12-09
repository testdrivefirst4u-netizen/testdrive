import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// Metadata for /dealers.
export const metadata: Metadata = buildMetadata({
  title: "Find Partner Car Dealers",
  description: "Partner car dealerships by city and brand. Book a test drive at a showroom or at home.",
  keywords: "car dealers near me, authorised car showroom, car dealership",
  canonicalPath: "/dealers",
});

export default function DealersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
