// No metadata here on purpose: a layout's canonical is inherited by every child route,
// which made all /used-cars/* subpages canonicalise to /used-cars. Each page (or its own
// sibling layout.tsx for "use client" pages) now declares its own metadata + canonical.
export default function UsedCarsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
