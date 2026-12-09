import type { Metadata } from "next";

// Tokenised, per-user confirmation page: never index, and don't inherit /test-drive's canonical.
export const metadata: Metadata = {
  title: "Confirm Your Test Drive",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function TestDriveConfirmLayout({ children }: { children: React.ReactNode }) {
  return children;
}
