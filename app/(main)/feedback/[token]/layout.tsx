import type { Metadata } from "next";

// Tokenised, per-user feedback page: never index.
export const metadata: Metadata = {
  title: "Share Your Test Drive Feedback",
  robots: { index: false, follow: false },
};

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
