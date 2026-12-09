import { notFound, permanentRedirect } from "next/navigation";
import { ViewPing } from "@/components/view-ping";
import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { VehicleDetailPage } from "@/components/vehicle-detail-page";
import { buildMetadata, vehicleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export const revalidate = 3600; // revalidate ISR every 1 hour

interface Props { params: Promise<{ brand: string; model: string }> }

export async function generateStaticParams() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { status: "PUBLISHED", type: "CAR" },
      select: { slug: true, brand: { select: { slug: true } } },
      take: 500,
    });
    return vehicles.map((v) => ({ brand: v.brand.slug, model: v.slug }));
  } catch {
    return [];
  }
}

async function getVehicle(brand: string, model: string) {
  return prisma.vehicle.findFirst({
    where: {
      slug: model,
      brand: { slug: brand },
      status: "PUBLISHED",
      type: "CAR", // bikes/EV/commercial have their own routes; avoid duplicate pages here
    },
    include: {
      brand: { select: { name: true, slug: true, logo: true } },
      category: { select: { name: true, slug: true } },
      variants: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      colours: { orderBy: { sortOrder: "asc" } },
      specGroups: {
        include: {
          group: true,
          specValues: { include: { specItem: true } },
        },
      },
      features: { orderBy: { sortOrder: "asc" } },
      faqs: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      seo: true,
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, model } = await params;
  const vehicle = await getVehicle(brand, model);
  if (!vehicle) return {};

  const seo = vehicle.seo;
  return buildMetadata({
    title: seo?.metaTitle || `${vehicle.brand.name} ${vehicle.name} Price, Specs & Features`,
    description: seo?.metaDescription || vehicle.shortDescription || `${vehicle.brand.name} ${vehicle.name} - Check price, specifications, features, mileage, colours and variants. Get best deals.`,
    keywords: seo?.metaKeywords || `${vehicle.brand.name} ${vehicle.name}, ${vehicle.name} price, ${vehicle.name} specifications`,
    ogImage: seo?.ogImage || vehicle.images[0]?.url || vehicle.featuredImage || undefined,
    canonicalPath: `/cars/${brand}/${model}`,
    canonicalOverride: seo?.canonicalUrl,
  });
}

export default async function CarDetailPage({ params }: Props) {
  const { brand, model } = await params;
  const vehicle = await getVehicle(brand, model);

  if (!vehicle) {
    // Vehicle re-typed (e.g. an EV first entered as CAR): send old /cars/ links to its new home.
    const moved = await prisma.vehicle.findFirst({
      where: { slug: model, brand: { slug: brand }, status: "PUBLISHED", type: { not: "CAR" } },
      select: { type: true },
    });
    const base = moved && ({ EV: "/ev", BIKE: "/bikes", SCOOTER: "/bikes", COMMERCIAL: "/commercial" } as Record<string, string>)[moved.type];
    if (base) permanentRedirect(`${base}/${brand}/${model}`);
    notFound();
  }


  const similar = await prisma.vehicle.findMany({
    where: { brandId: vehicle.brandId, status: "PUBLISHED", id: { not: vehicle.id } },
    take: 6,
    include: { brand: { select: { name: true, slug: true } }, images: { where: { sortOrder: 0 }, take: 1 } },
  });

  const jsonLd = [
    vehicleJsonLd({
      name: vehicle.name,
      brand: vehicle.brand.name,
      description: vehicle.description,
      priceMin: vehicle.priceMin,
      priceMax: vehicle.priceMax,
      image: vehicle.images[0]?.url,
      url: `/cars/${brand}/${model}`,
      discontinued: (vehicle as any).availabilityStatus === "discontinued",
    }),
    breadcrumbJsonLd([
      { name: "Home",              url: "/" },
      { name: "Cars",              url: "/cars" },
      { name: vehicle.brand.name, url: `/cars?brand=${brand}` },
      { name: vehicle.name,       url: `/cars/${brand}/${model}` },
    ]),
    ...(vehicle.faqs.length > 0 ? [faqJsonLd(
      vehicle.faqs.map(f => ({ question: f.question, answer: f.answer }))
    )] : []),
    // Admin-authored custom JSON-LD (Seo.schema) — additive, alongside the standard schema above.
    ...(vehicle.seo?.schema ? [vehicle.seo.schema] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ViewPing kind="vehicle" ids={[vehicle.id]} />
      <VehicleDetailPage vehicle={vehicle as any} similar={similar as any} vehicleType="car" />
    </>
  );
}
