import type { Metadata } from "next";

// Developer playground for the rich-text editor — never index.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function TestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
