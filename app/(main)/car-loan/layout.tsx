import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

// page.tsx is a client component, so its metadata lives here.
export const metadata: Metadata = buildMetadata({
  title: "New Car Loan — Compare Interest Rates & EMI",
  description: "Compare new car loan interest rates, check eligibility and documents, and estimate your monthly EMI before you apply.",
  keywords: "car loan, car loan interest rate, car loan emi, car finance india",
  canonicalPath: "/car-loan",
});

export default function CarLoanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
