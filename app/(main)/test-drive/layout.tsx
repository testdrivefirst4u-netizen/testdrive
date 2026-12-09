import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
// confirm/[token] has its own layout that sets noindex.
export const metadata: Metadata = buildMetadata({
  title: "Book a Test Drive at Home or at a Dealership",
  description: "Book a free test drive of a new car, bike or EV. Choose a home test drive or a dealership visit, pick a time slot and get a confirmation.",
  keywords: "book test drive, home test drive, car test drive, test drive near me",
  canonicalPath: "/test-drive",
});

export default function TestDriveLayout({ children }: { children: React.ReactNode }) {
  return children;
}
