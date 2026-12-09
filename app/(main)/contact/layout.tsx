import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "Contact Us",
  description: "Get in touch with the TestDriveFirst team by phone, email or the contact form for questions about vehicles, test drives, dealers or partnerships.",
  canonicalPath: "/contact",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
