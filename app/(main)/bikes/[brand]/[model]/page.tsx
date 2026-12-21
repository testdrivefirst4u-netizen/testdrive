import { notFound } from "next/navigation";
import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { VehicleDetailPage } from "@/components/vehicle-detail-page";
import { buildMetadata, vehicleJsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { vehicleAnswers, vehicleSeoText, mergeFaqs, fullVehicleName } from "@/lib/vehicle-answers";

export const revalidate = 3600;

interface Props { params: Promise<{ brand: string; model: string }> }

export async function generateStaticParams() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { status: "PUBLISHED", type: { in: ["BIKE", "SCOOTER"] } },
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
    where: { slug: model, brand: { slug: brand }, status: "PUBLISHED", type: { in: ["BIKE", "SCOOTER"] } },
    include: {
      brand: { select: { name: true, slug: true, logo: true } },
      category: { select: { name: true, slug: true } },
      variants: { where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      colours: { orderBy: { sortOrder: "asc" } },
      specGroups: { include: { group: true, specValues: { include: { specItem: true } } } },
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
  const text = vehicleSeoText(vehicle);
  return buildMetadata({
    title: seo?.metaTitle || text.title,
    description: seo?.metaDescription || text.description,
    keywords: seo?.metaKeywords || `${vehicle.brand.name} ${vehicle.name}, ${vehicle.name} price, ${vehicle.name} mileage`,
    ogImage: seo?.ogImage || vehicle.images[0]?.url || vehicle.featuredImage || undefined,
    canonicalPath: `/bikes/${brand}/${model}`,
    canonicalOverride: seo?.canonicalUrl,
  });
}

export default async function BikeDetailPage({ params }: Props) {
  const { brand, model } = await params;
  const vehicle = await getVehicle(brand, model);
  if (!vehicle) notFound();


  const similar = await prisma.vehicle.findMany({
    where: { type: { in: ["BIKE", "SCOOTER"] }, status: "PUBLISHED", id: { not: vehicle.id } },
    take: 6,
    include: { brand: { select: { name: true, slug: true } }, images: { where: { sortOrder: 0 }, take: 1 } },
  });

  const answers = await vehicleAnswers(vehicle);
  const faqs = mergeFaqs(vehicle.faqs, answers.faqs);

  const jsonLd = [
    vehicleJsonLd({
      name: fullVehicleName(vehicle), brand: vehicle.brand.name,
      description: vehicle.description || answers.summary,
      priceMin: vehicle.priceMin, priceMax: vehicle.priceMax,
      image: vehicle.images[0]?.url,
      url: `/bikes/${brand}/${model}`,
      discontinued: (vehicle as any).availabilityStatus === "discontinued",
    }),
    breadcrumbJsonLd([
      { name: "Home",              url: "/" },
      { name: "Bikes",             url: "/bikes" },
      { name: vehicle.brand.name, url: `/bikes?brand=${brand}` },
      { name: vehicle.name,       url: `/bikes/${brand}/${model}` },
    ]),
    ...(faqs.length > 0 ? [faqJsonLd(faqs)] : []),
    ...(vehicle.seo?.schema ? [vehicle.seo.schema] : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <VehicleDetailPage summary={answers.summary} faqs={faqs} vehicle={vehicle as any} similar={similar as any} vehicleType="bike" />
    </>
  );
}
