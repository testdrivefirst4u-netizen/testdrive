import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.jsx is a client component, so its metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "Car Visual Stories",
  description: "Quick visual stories on new cars, launches and features — browse photos and highlights at a glance.",
  canonicalPath: "/visual-stories",
});

export default function VisualStoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
