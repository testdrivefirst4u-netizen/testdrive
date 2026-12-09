import type { Metadata } from "next";

// Private client report: keep it out of search engines. Consider putting it behind a login.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AudiLayout({ children }: { children: React.ReactNode }) {
  return children;
}
