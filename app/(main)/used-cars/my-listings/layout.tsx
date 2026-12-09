import type { Metadata } from "next";

// Per-user dashboard: keep out of search indexes.
export const metadata: Metadata = {
  title: "My Car Listings",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function MyListingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
