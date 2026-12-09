import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Zap } from "lucide-react";
import prisma from "@/lib/prisma";
import { buildMetadata, breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/price";
import { kindForType, onRoadHyderabad, evWaiverActive } from "@/lib/onroad-telangana";
import { CITY_SEGMENT, type Bucket } from "@/components/city-onroad-page";

// Hub for every "<model> on-road price in Hyderabad" page: gives crawlers one place that links them all.
export const revalidate = 3600;

const monthYear = () => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: `On-Road Price in Hyderabad (${monthYear()}): Cars, Bikes & EVs`,
    description:
      "On-road prices in Hyderabad for every new car, bike, scooter and electric vehicle, with Telangana life tax, registration and insurance included. Book a free test drive in Hyderabad.",
    keywords: "on road price hyderabad, car price in hyderabad, bike on road price hyderabad, telangana road tax, ev price hyderabad",
    canonicalPath: "/hyderabad",
  });
}

const SECTIONS: { bucket: Bucket; title: string; types: ("CAR" | "BIKE" | "SCOOTER" | "EV")[] }[] = [
  { bucket: "cars", title: "Cars", types: ["CAR"] },
  { bucket: "ev", title: "Electric cars", types: ["EV"] },
  { bucket: "bikes", title: "Bikes & scooters", types: ["BIKE", "SCOOTER"] },
];

export default async function HyderabadHub() {
  const vehicles = await prisma.vehicle.findMany({
    where: { status: "PUBLISHED", type: { in: ["CAR", "EV", "BIKE", "SCOOTER"] }, availabilityStatus: { not: "discontinued" }, priceMin: { gt: 0 } },
    select: { name: true, slug: true, type: true, isElectric: true, engine: true, priceMin: true, brand: { select: { name: true, slug: true } } },
    orderBy: [{ priceMin: "asc" }],
  }).catch(() => []);

  const sections = SECTIONS.map((s) => ({
    ...s,
    items: vehicles
      .filter((v) => s.types.includes(v.type as never))
      .map((v) => ({
        name: `${v.brand.name} ${v.name}`,
        url: `/${s.bucket}/${v.brand.slug}/${v.slug}/${CITY_SEGMENT}`,
        exShowroom: v.priceMin!,
        onRoad: onRoadHyderabad(v.priceMin!, kindForType(v.type), { electric: v.type === "EV" || v.isElectric, engine: v.engine }).total,
      })),
  }));

  const jsonLd = [
    breadcrumbJsonLd([{ name: "Home", url: "/" }, { name: "On-road prices in Hyderabad", url: "/hyderabad" }]),
    itemListJsonLd(sections.flatMap((s) => s.items).map(({ name, url }) => ({ name: `${name} on-road price in Hyderabad`, url }))),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="bg-slate-50 min-h-screen">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full px-2.5 py-1 mb-3">
            <MapPin className="w-3.5 h-3.5" /> Hyderabad, Telangana · {monthYear()}
          </p>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">On-road prices in Hyderabad</h1>
          <p className="text-slate-600 mt-3 max-w-3xl">
            The price you actually pay in Hyderabad for every new car, bike and EV we list: ex-showroom price plus Telangana
            life tax (13–21% for cars, 9–18% for two-wheelers), registration, the road safety cess and insurance. Open any
            model for its variant-wise Hyderabad price and a free test drive.
          </p>
          {evWaiverActive() && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-emerald-800 bg-emerald-50 rounded-lg px-3 py-2">
              <Zap className="w-4 h-4" /> Electric vehicles pay 0% life tax and no registration fee in Telangana until 31 December 2026.
            </p>
          )}

          {sections.map((s) => s.items.length > 0 && (
            <section key={s.bucket} className="mt-10">
              <h2 className="text-xl font-bold text-slate-900 mb-4">{s.title} on-road price in Hyderabad ({s.items.length})</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {s.items.map((it) => (
                  <Link key={it.url} href={it.url} className="bg-white rounded-xl border border-slate-100 hover:border-blue-300 p-4 transition-colors">
                    <p className="font-semibold text-slate-800 text-sm">{it.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      <span className="text-blue-700 font-bold text-sm">{formatPrice(it.onRoad)}</span> on-road · ex-showroom {formatPrice(it.exShowroom)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ))}

          <p className="text-xs text-slate-400 mt-10">
            Starting on-road prices are estimates for the base variant, for an individual buyer. Dealers may add accessories,
            handling or extended warranty charges.
          </p>
        </div>
      </div>
    </>
  );
}
