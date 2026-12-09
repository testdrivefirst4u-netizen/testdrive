import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata (and own canonical) lives here.
export const metadata: Metadata = buildMetadata({
  title: "Used Car Loan — Check Eligibility & EMI",
  description: "Check eligibility for a used car loan, compare interest rates and estimate your EMI before you apply.",
  keywords: "used car loan, second hand car loan, used car loan emi, used car finance",
  canonicalPath: "/used-cars/loan",
});

export default function UsedCarLoanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
