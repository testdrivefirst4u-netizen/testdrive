import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { YEAR_RANGE } from "@/lib/year";

export const metadata: Metadata = buildMetadata({
  title: `Electric Vehicles in India ${YEAR_RANGE} - EV Prices, Range & Reviews`,
  description:
    "Discover the best electric cars, scooters, and bikes in India. Compare EV prices, range, charging time, and government subsidies. Go green with zero-emission vehicles.",
  keywords:
    "electric vehicles india, ev cars india, electric scooters, ola electric, ather 450x, tata nexon ev, electric car price, best ev india",
  canonicalPath: "/ev",
});

export default function EVLayout({ children }: { children: React.ReactNode }) {
  return children;
}
