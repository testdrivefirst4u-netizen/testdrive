import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight, ArrowLeftRight, Calculator, Star, Newspaper, MapPin,
  ShieldCheck, CalendarCheck, Rocket,
} from "lucide-react";
import prisma from "@/lib/prisma";
import { formatPriceShort } from "@/lib/price";

type Segment = {
  key: string;
  label: string;
  blurb: string;
  href: string;
  where: Record<string, unknown>;
  tint: string; // card background
  accent: string; // text accent
  prefer?: string; // vehicle slug with a clean studio cut-out to feature (falls back to most popular)
};

const SEGMENTS: Segment[] = [
  { key: "cars", label: "New Cars", blurb: "Hatchbacks, sedans, SUVs & MPVs", href: "/cars",
    where: { type: "CAR", isElectric: false }, tint: "from-blue-50 via-white to-slate-50", accent: "text-blue-700" },
  { key: "bikes", label: "Bikes & Scooters", blurb: "Commuters to superbikes", href: "/bikes",
    where: { type: { in: ["BIKE", "SCOOTER"] } }, tint: "from-orange-50 via-white to-slate-50", accent: "text-orange-600" },
  { key: "ev", label: "Electric", blurb: "EV cars and e-scooters", href: "/ev",
    where: { OR: [{ isElectric: true }, { type: "EV" }] }, tint: "from-emerald-50 via-white to-slate-50", accent: "text-emerald-700" },
  { key: "commercial", label: "Commercial", blurb: "Pickups, vans & trucks", href: "/commercial",
    where: { type: "COMMERCIAL" }, tint: "from-violet-50 via-white to-slate-50", accent: "text-violet-700", prefer: "force-traveller" },
];

const TOOLS = [
  { icon: Rocket, label: "New Launches", sub: "Just launched & upcoming", href: "/new-car-launches" },
  { icon: ArrowLeftRight, label: "Compare", sub: "Specs side by side", href: "/compare" },
  { icon: Calculator, label: "EMI Calculator", sub: "Plan your loan", href: "/emi-calculator" },
  { icon: CalendarCheck, label: "Book a Test Drive", sub: "At home or showroom", href: "/test-drive" },
  { icon: MapPin, label: "Dealers", sub: "Authorised showrooms", href: "/dealers" },
  { icon: ShieldCheck, label: "Insurance", sub: "Get a quote", href: "/insurance" },
  { icon: Star, label: "Reviews", sub: "Road tests", href: "/reviews" },
  { icon: Newspaper, label: "News", sub: "Auto industry updates", href: "/news" },
];

async function loadSegments() {
  const base = { status: "PUBLISHED" as const, availabilityStatus: { not: "discontinued" } };
  return Promise.all(
    SEGMENTS.map(async (s) => {
      const where = { ...base, ...s.where };
      try {
        const [count, brands, cheapest, hero] = await Promise.all([
          prisma.vehicle.count({ where }),
          prisma.vehicle.findMany({ where, select: { brandId: true }, distinct: ["brandId"] }),
          prisma.vehicle.findFirst({ where: { ...where, priceMin: { gt: 0 } }, orderBy: { priceMin: "asc" }, select: { priceMin: true } }),
          prisma.vehicle.findFirst({
            where: { ...where, featuredImage: { not: null }, ...(s.prefer ? { slug: s.prefer } : {}) },
            orderBy: [{ isPopular: "desc" }, { viewCount: "desc" }],
            select: { name: true, featuredImage: true, brand: { select: { name: true } } },
          }),
        ]);
        const featured = hero ?? (s.prefer
          ? await prisma.vehicle.findFirst({ where: { ...where, featuredImage: { not: null } }, orderBy: [{ isPopular: "desc" }, { viewCount: "desc" }], select: { name: true, featuredImage: true, brand: { select: { name: true } } } })
          : null);
        return { ...s, count, brands: brands.length, from: cheapest?.priceMin ?? null, hero: featured };
      } catch {
        return { ...s, count: 0, brands: 0, from: null, hero: null };
      }
    }),
  );
}

export async function CategoryNav() {
  const segments = (await loadSegments()).filter((s) => s.count > 0);

  return (
    <section className="py-12 bg-white border-b border-slate-100">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="section-eyebrow mb-1">Explore</p>
            <h2 className="section-title">What are you looking for?</h2>
          </div>
        </div>

        {/* Vehicle segments: real counts, starting prices and a real model from each segment */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {segments.map((s) => (
            <Link
              key={s.key}
              href={s.href}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br ${s.tint} transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/5`}
            >
              <div className="px-4 pt-4 sm:px-5 sm:pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[15px] sm:text-lg font-bold text-slate-900 leading-tight">{s.label}</h3>
                    <p className="hidden sm:block text-[13px] text-slate-500 mt-0.5">{s.blurb}</p>
                  </div>
                  <span className="mt-0.5 hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200 transition-colors group-hover:bg-slate-900 group-hover:ring-slate-900">
                    <ArrowRight className="h-4 w-4 text-slate-700 transition-colors group-hover:text-white" />
                  </span>
                </div>
              </div>

              <div className="relative mx-2 sm:mx-3 mt-1 sm:mt-2 h-24 sm:h-40">
                {s.hero?.featuredImage && (
                  <Image
                    src={s.hero.featuredImage}
                    alt={`${s.hero.brand.name} ${s.hero.name}`}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 22vw"
                    className="object-contain drop-shadow-[0_18px_18px_rgba(15,23,42,0.14)] transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                )}
              </div>

              <div className="mt-auto flex flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 border-t border-slate-200/70 bg-white/70 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-[13px] backdrop-blur-sm">
                <span className="text-slate-600">
                  <strong className="font-semibold text-slate-900">{s.count}</strong> models
                  <span className="hidden sm:inline"><span className="mx-1.5 text-slate-300">·</span>
                  <strong className="font-semibold text-slate-900">{s.brands}</strong> brands</span>
                </span>
                {s.from !== null && (
                  <span className="text-slate-500">
                    from <strong className={`font-semibold ${s.accent}`}>{formatPriceShort(s.from)}</strong>
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>

        {/* Tools & services */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 overflow-hidden">
          {TOOLS.map((t, i) => {
            const Icon = t.icon;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white
                  ${i % 2 === 1 ? "border-l border-slate-200/80" : ""}
                  ${i % 4 !== 0 ? "md:border-l md:border-slate-200/80" : "md:border-l-0"}
                  ${i >= 2 ? "border-t border-slate-200/80" : ""}
                  ${i < 4 ? "md:border-t-0" : "md:border-t md:border-slate-200/80"}`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-slate-200 transition-colors group-hover:bg-blue-700 group-hover:ring-blue-700">
                  <Icon className="h-[18px] w-[18px] text-blue-700 transition-colors group-hover:text-white" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-800 leading-tight">{t.label}</span>
                  <span className="block truncate text-xs text-slate-500 mt-0.5">{t.sub}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
