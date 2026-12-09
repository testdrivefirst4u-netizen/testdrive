import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import prisma from "@/lib/prisma";
import { buildMetadata, breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo";
import { BrandVehicleCard } from "@/components/brand-vehicle-card";

export const revalidate = 3600;

interface Props { params: Promise<{ brand: string }> }

export async function generateStaticParams() {
  try {
    const brands = await prisma.brand.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } });
    return brands.map((b) => ({ brand: b.slug }));
  } catch {
    return [];
  }
}

async function getBrandWithVehicles(slug: string) {
  const brand = await prisma.brand.findFirst({ where: { slug, status: "PUBLISHED" }, include: { seo: true } });
  if (!brand) return null;

  const vehicles = await prisma.vehicle.findMany({
    where: { brandId: brand.id, status: "PUBLISHED", type: "EV" },
    include: {
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
    orderBy: [{ isPopular: "desc" }, { name: "asc" }],
  });

  return { brand, vehicles };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand: brandSlug } = await params;
  const data = await getBrandWithVehicles(brandSlug);
  if (!data) return {};
  const { brand, vehicles } = data;
  const seo = brand.seo;

  return buildMetadata({
    title: seo?.metaTitle || `${brand.name} Electric Vehicles — Price, Range & Specifications`,
    description: seo?.metaDescription || brand.description || `Explore all ${brand.name} electric vehicles in India — ${vehicles.length} model${vehicles.length === 1 ? "" : "s"} with price, range, battery, and charging specifications.`,
    keywords: seo?.metaKeywords || `${brand.name} EV, ${brand.name} electric vehicle price, ${brand.name} EV models India`,
    ogImage: seo?.ogImage || brand.logo || undefined,
    canonicalPath: `/ev/${brandSlug}`,
    canonicalOverride: seo?.canonicalUrl,
  });
}

export default async function EvBrandPage({ params }: Props) {
  const { brand: brandSlug } = await params;
  const data = await getBrandWithVehicles(brandSlug);
  // A brand with no published models of this type is an empty page: return 404, not a thin 200.
  if (!data || data.vehicles.length === 0) notFound();
  const { brand, vehicles } = data;

  const jsonLd = [
    breadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: "Electric Vehicles", url: "/ev" },
      { name: brand.name, url: `/ev/${brandSlug}` },
    ]),
    ...(vehicles.length > 0 ? [itemListJsonLd(
      vehicles.map((v) => ({ name: `${brand.name} ${v.name}`, url: `/ev/${brandSlug}/${v.slug}` }))
    )] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="min-h-screen bg-slate-50">
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 text-white py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <nav className="flex items-center gap-1.5 text-xs text-blue-300 mb-5">
              <Link href="/" className="hover:text-white">Home</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/ev" className="hover:text-white">Electric Vehicles</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-white">{brand.name}</span>
            </nav>
            <div className="flex items-center gap-4">
              {brand.logo && (
                <div className="relative w-16 h-16 bg-white rounded-2xl p-2 shrink-0">
                  <Image src={brand.logo} alt={brand.name} fill className="object-contain p-1" />
                </div>
              )}
              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold mb-1">{brand.name} Electric Vehicles</h1>
                <p className="text-blue-200 text-sm">
                  {vehicles.length} model{vehicles.length === 1 ? "" : "s"} available in India
                </p>
              </div>
            </div>
            {brand.description && (
              <p className="text-blue-100 text-sm mt-5 max-w-3xl leading-relaxed">{brand.description}</p>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {vehicles.length === 0 ? (
            <div className="text-center py-24 text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl">
              No {brand.name} EV models are currently listed.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {vehicles.map((v) => (
                <BrandVehicleCard key={v.slug} vehicle={v} href={`/ev/${brandSlug}/${v.slug}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
