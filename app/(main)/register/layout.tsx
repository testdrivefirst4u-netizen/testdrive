import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "Create an Account",
  description: "Create a free TestDriveFirst account to save vehicles, set price alerts and manage your test drive bookings.",
  canonicalPath: "/register",
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
