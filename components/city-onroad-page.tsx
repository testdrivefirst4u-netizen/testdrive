import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, CalendarCheck, Info, Zap, ChevronRight } from "lucide-react";
import prisma from "@/lib/prisma";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { formatPrice } from "@/lib/price";
import {
  CITY, RULES_UPDATED, EV_WAIVER_UNTIL, kindForType, onRoadHyderabad, slabTable, type OnRoad, type VehicleKind,
} from "@/lib/onroad-telangana";

// Shared "<Model> on-road price in Hyderabad" page for /cars, /bikes and /ev.

export type Bucket = "cars" | "bikes" | "ev";
export const CITY_SEGMENT = "on-road-price-hyderabad";

const TYPES: Record<Bucket, ("CAR" | "BIKE" | "SCOOTER" | "EV")[]> = {
  cars: ["CAR"],
  bikes: ["BIKE", "SCOOTER"],
  ev: ["EV"],
};
const BUCKET_LABEL: Record<Bucket, string> = { cars: "Cars", bikes: "Bikes", ev: "Electric Cars" };

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const pct = (r: number) => `${Math.round(r * 100)}%`;
const monthYear = () => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());

export async function cityStaticParams(bucket: Bucket) {
  try {
    const vs = await prisma.vehicle.findMany({
      where: { status: "PUBLISHED", type: { in: TYPES[bucket] }, availabilityStatus: { not: "discontinued" }, priceMin: { gt: 0 } },
      select: { slug: true, brand: { select: { slug: true } } },
      take: 500,
    });
    return vs.map((v) => ({ brand: v.brand.slug, model: v.slug }));
  } catch {
    return [];
  }
}

async function load(bucket: Bucket, brand: string, model: string) {
  const v = await prisma.vehicle.findFirst({
    where: {
      slug: model, brand: { slug: brand }, status: "PUBLISHED", type: { in: TYPES[bucket] },
      availabilityStatus: { not: "discontinued" }, priceMin: { gt: 0 },
    },
    select: {
      id: true, name: true, slug: true, type: true, isElectric: true, engine: true, bodyType: true, segment: true,
      priceMin: true, priceMax: true, mileage: true, range: true, featuredImage: true, updatedAt: true, brandId: true,
      brand: { select: { name: true, slug: true } },
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      variants: {
        where: { status: "PUBLISHED", priceMin: { gt: 0 } },
        select: { name: true, priceMin: true, fuelType: true, transmission: true, engine: true },
        orderBy: { priceMin: "asc" },
      },
    },
  });
  if (!v) return null;

  const kind: VehicleKind = kindForType(v.type);
  const isEv = (fuel?: string | null) => v.type === "EV" || v.isElectric || /electric/i.test(fuel ?? "");

  type Row = { name: string; detail: string; price: OnRoad };
  let rows: Row[] = v.variants.map((x) => ({
    name: x.name,
    detail: [x.fuelType, x.transmission].filter(Boolean).join(" · "),
    price: onRoadHyderabad(x.priceMin!, kind, { electric: isEv(x.fuelType), engine: x.engine ?? v.engine }),
  }));
  // Dedupe identical names (some catalogues list the same trim twice)
  rows = rows.filter((r, i) => rows.findIndex((o) => o.name === r.name && o.price.exShowroom === r.price.exShowroom) === i);
  if (!rows.length) {
    rows.push({ name: "Base variant", detail: "", price: onRoadHyderabad(v.priceMin!, kind, { electric: isEv(), engine: v.engine }) });
    if (v.priceMax && v.priceMax > v.priceMin!) {
      rows.push({ name: "Top variant", detail: "", price: onRoadHyderabad(v.priceMax, kind, { electric: isEv(), engine: v.engine }) });
    }
  }
  const base = rows[0];
  const top = rows.reduce((a, b) => (b.price.total > a.price.total ? b : a), base);

  return { v, kind, rows, base, top, fullName: `${v.brand.name} ${v.name}` };
}

export async function cityMetadata(bucket: Bucket, brand: string, model: string): Promise<Metadata> {
  const d = await load(bucket, brand, model);
  if (!d) return {};
  const { v, base, top, fullName } = d;
  const range = top.price.total > base.price.total ? `${formatPrice(base.price.total)} – ${formatPrice(top.price.total)}` : formatPrice(base.price.total);
  const tax = base.price.evWaiver ? "0% road tax (EV waiver)" : `${pct(base.price.lifeTaxRate)} Telangana road tax`;
  return buildMetadata({
    title: `${fullName} On-Road Price in Hyderabad (${monthYear()})`,
    description: `${fullName} on-road price in Hyderabad: ${range}. Variant-wise prices with ${tax}, registration and insurance. Book a free test drive in Hyderabad.`,
    keywords: `${fullName} on road price hyderabad, ${v.name} price in hyderabad, ${v.name} on road price telangana, ${v.name} road tax hyderabad`,
    ogImage: v.images[0]?.url || v.featuredImage || undefined,
    canonicalPath: `/${bucket}/${brand}/${model}/${CITY_SEGMENT}`,
  });
}

export async function CityOnRoadPage({ bucket, brand, model }: { bucket: Bucket; brand: string; model: string }) {
  const d = await load(bucket, brand, model);
  if (!d) notFound();
  const { v, kind, rows, base, top, fullName } = d;
  const modelUrl = `/${bucket}/${brand}/${model}`;
  const pageUrl = `${modelUrl}/${CITY_SEGMENT}`;
  const img = v.images[0]?.url || v.featuredImage;
  const ev = base.price.evWaiver || rows.some((r) => r.price.evWaiver);

  const [dealers, similarRaw] = await Promise.all([
    prisma.dealer.findMany({
      where: { brandId: v.brandId, status: "ACTIVE", city: { equals: CITY.slug, mode: "insensitive" } },
      select: { name: true, address: true },
      take: 6,
    }).catch(() => []),
    prisma.vehicle.findMany({
      where: {
        status: "PUBLISHED", type: { in: TYPES[bucket] }, id: { not: v.id }, availabilityStatus: { not: "discontinued" },
        priceMin: { gte: v.priceMin! * 0.7, lte: v.priceMin! * 1.3 },
      },
      select: { name: true, slug: true, type: true, isElectric: true, engine: true, priceMin: true, brand: { select: { name: true, slug: true } } },
      orderBy: { viewCount: "desc" },
      take: 6,
    }).catch(() => []),
  ]);
  const similar = similarRaw.map((s) => ({
    ...s,
    onRoad: onRoadHyderabad(s.priceMin!, kindForType(s.type), { electric: s.type === "EV" || s.isElectric, engine: s.engine }).total,
  }));

  // Simple EMI illustration: 20% down, 9% p.a., 5 years
  const loan = base.price.total * 0.8;
  const r = 0.09 / 12;
  const emi = Math.round((loan * r * Math.pow(1 + r, 60)) / (Math.pow(1 + r, 60) - 1));

  const waiverEnd = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    .format(new Date(EV_WAIVER_UNTIL.getTime() - 1));
  const taxSentence = base.price.evWaiver
    ? `Electric vehicles registered in Telangana pay no life tax and no registration fee until ${waiverEnd} under the state EV policy, so the ${fullName} costs much less on-road in Hyderabad than its ex-showroom-plus-tax price elsewhere.`
    : `Telangana charges a one-time life tax of ${pct(base.price.lifeTaxRate)} on the ${fullName}'s ${base.name} (ex-showroom ${rupees(base.price.exShowroom)}), which is ${rupees(base.price.lifeTax)}.${top !== base && top.price.lifeTaxRate !== base.price.lifeTaxRate ? ` Pricier variants fall in the ${pct(top.price.lifeTaxRate)} slab.` : ""}`;

  const faqs = [
    {
      question: `What is the on-road price of the ${fullName} in Hyderabad?`,
      answer: top !== base
        ? `The ${fullName} costs about ${rupees(base.price.total)} on-road in Hyderabad for the ${base.name}, going up to about ${rupees(top.price.total)} for the ${top.name}. This includes Telangana life tax, registration, the road safety cess and insurance.`
        : `The ${fullName} costs about ${rupees(base.price.total)} on-road in Hyderabad, including Telangana life tax, registration, the road safety cess and insurance.`,
    },
    { question: `How much road tax is charged on the ${fullName} in Hyderabad?`, answer: taxSentence },
    {
      question: `What is included in the ${v.name} on-road price in Hyderabad?`,
      answer: `Ex-showroom price, Telangana life tax, RTO registration with HSRP number plates, the one-time road safety cess, and ${kind === "car" ? "first-year comprehensive insurance with 3-year third-party cover" : "first-year own-damage insurance with 5-year third-party cover"}${base.price.tcs ? ", plus 1% TCS (claimable against your income tax)" : ""}${kind === "car" ? " and a FASTag" : ""}. Accessories and extended warranty are extra.`,
    },
    {
      question: `What is the EMI for the ${fullName} in Hyderabad?`,
      answer: `With 20% down payment (${rupees(base.price.total * 0.2)}) on the ${base.name} and a 5-year loan at 9% interest, the EMI is about ${rupees(emi)} a month. Your bank's rate and tenure will change this.`,
    },
    {
      question: `Can I take a test drive of the ${fullName} in Hyderabad?`,
      answer: `Yes. Book a free test drive on TestDriveFirst and a ${v.brand.name} dealer in Hyderabad will bring the ${v.name} to your home or office, or confirm a showroom slot.`,
    },
  ];

  const jsonLd = [
    breadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: BUCKET_LABEL[bucket], url: `/${bucket}` },
      { name: fullName, url: modelUrl },
      { name: "On-road price in Hyderabad", url: pageUrl },
    ]),
    faqJsonLd(faqs),
  ];

  const lines: [string, number, string?][] = [
    ["Ex-showroom price", base.price.exShowroom],
    [base.price.evWaiver ? "Life tax (EV waiver)" : `Life tax (${pct(base.price.lifeTaxRate)})`, base.price.lifeTax],
    ["Registration, HSRP plates & RC", base.price.registration, "approx."],
    ["Road safety cess", base.price.cess],
    ["Insurance", base.price.insurance, "approx."],
    ...(base.price.tcs ? ([["TCS (1%, refundable)", base.price.tcs]] as [string, number][]) : []),
    ...(base.price.fastag ? ([["FASTag", base.price.fastag, "approx."]] as [string, number, string][]) : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="bg-slate-50 min-h-screen overflow-x-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
          <nav className="text-xs text-slate-500 flex flex-wrap items-center gap-1 mb-4" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-blue-700">Home</Link><ChevronRight className="w-3 h-3" />
            <Link href={`/${bucket}`} className="hover:text-blue-700">{BUCKET_LABEL[bucket]}</Link><ChevronRight className="w-3 h-3" />
            <Link href={modelUrl} className="hover:text-blue-700">{fullName}</Link><ChevronRight className="w-3 h-3" />
            <span className="text-slate-700">Hyderabad</span>
          </nav>

          <header className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 sm:p-7 grid md:grid-cols-[1fr_280px] gap-6 items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-full px-2.5 py-1 mb-3">
                <MapPin className="w-3.5 h-3.5" /> Hyderabad, Telangana · {monthYear()}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                {fullName} On-Road Price in Hyderabad
              </h1>
              <p className="mt-3 text-3xl font-black text-blue-700">
                {formatPrice(base.price.total)}{top !== base && <span className="text-slate-400 font-bold"> – {formatPrice(top.price.total)}</span>}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Ex-showroom {formatPrice(base.price.exShowroom)}{top !== base && ` – ${formatPrice(top.price.exShowroom)}`} · includes Telangana life tax, registration & insurance
              </p>
              {ev && (
                <p className="mt-3 inline-flex items-start gap-1.5 text-xs text-emerald-800 bg-emerald-50 rounded-lg px-3 py-2">
                  <Zap className="w-3.5 h-3.5 mt-0.5 shrink-0" /> 0% life tax and registration fee for EVs in Telangana until {waiverEnd}.
                </p>
              )}
              <div className="flex flex-wrap gap-2 mt-5">
                <Link href="/test-drive" className="inline-flex items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-4 py-2.5">
                  <CalendarCheck className="w-4 h-4" /> Book free test drive in Hyderabad
                </Link>
                <Link href={modelUrl} className="inline-flex items-center rounded-xl border border-slate-200 bg-white hover:border-blue-300 text-sm font-semibold text-slate-700 px-4 py-2.5">
                  Specs, colours & photos
                </Link>
              </div>
            </div>
            {img && (
              <div className="relative h-44 md:h-52">
                <Image src={img} alt={`${fullName} on-road price in Hyderabad`} fill sizes="280px" className="object-contain" priority />
              </div>
            )}
          </header>

          <section className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <h2 className="text-lg font-bold text-slate-900 px-5 pt-5">{v.name} variant-wise on-road price in Hyderabad</h2>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left font-semibold px-5 py-2.5">Variant</th>
                    <th className="hidden sm:table-cell text-right font-semibold px-3 py-2.5">Ex-showroom</th>
                    <th className="hidden sm:table-cell text-right font-semibold px-3 py-2.5">Life tax</th>
                    <th className="text-right font-semibold px-5 py-2.5">On-road<span className="hidden sm:inline"> Hyderabad</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, i) => (
                    <tr key={i}>
                      <td className="px-5 py-3">
                        <span className="font-semibold text-slate-800">{row.name}</span>
                        <span className="block sm:hidden text-xs text-slate-400">Ex-showroom {rupees(row.price.exShowroom)}</span>
                        {row.detail && <span className="block text-xs text-slate-400">{row.detail}</span>}
                      </td>
                      <td className="hidden sm:table-cell px-3 py-3 text-right text-slate-600 whitespace-nowrap">{rupees(row.price.exShowroom)}</td>
                      <td className="hidden sm:table-cell px-3 py-3 text-right text-slate-600 whitespace-nowrap">{row.price.evWaiver ? "₹0" : rupees(row.price.lifeTax)}</td>
                      <td className="px-5 py-3 text-right font-bold text-slate-900 whitespace-nowrap">{rupees(row.price.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-6 grid md:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h2 className="text-lg font-bold text-slate-900">Price breakdown: {base.name}</h2>
              <dl className="mt-3 text-sm divide-y divide-slate-100">
                {lines.map(([label, amount, note]) => (
                  <div key={label} className="flex justify-between py-2">
                    <dt className="text-slate-600">{label}{note && <span className="text-slate-400 text-xs"> ({note})</span>}</dt>
                    <dd className="font-medium text-slate-800">{rupees(amount)}</dd>
                  </div>
                ))}
                <div className="flex justify-between py-2.5">
                  <dt className="font-bold text-slate-900">On-road price, Hyderabad</dt>
                  <dd className="font-black text-blue-700">{rupees(base.price.total)}</dd>
                </div>
              </dl>
              <p className="text-xs text-slate-500 mt-2">EMI from about <strong>{rupees(emi)}/month</strong> (20% down, 9%, 5 years).</p>
            </section>

            <section className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h2 className="text-lg font-bold text-slate-900">Telangana life tax on {kind === "car" ? "cars" : "two-wheelers"}</h2>
              <p className="text-sm text-slate-600 mt-2">{taxSentence}</p>
              <table className="w-full text-sm mt-3">
                <tbody className="divide-y divide-slate-100">
                  {slabTable(kind).map((s) => (
                    <tr key={s.from}>
                      <td className="py-1.5 text-slate-600">
                        {s.to == null ? `Above ${formatPrice(s.from)}` : s.from === 0 ? `Up to ${formatPrice(s.to)}` : `${formatPrice(s.from)} – ${formatPrice(s.to)}`}
                      </td>
                      <td className="py-1.5 text-right font-semibold text-slate-800">{pct(s.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-400 mt-3 flex gap-1.5">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                For a new vehicle owned by an individual (G.O.Ms.No.53, Aug 2025). Company-owned and second {kind === "car" ? "cars" : "vehicles"} pay a higher rate. Rules checked {RULES_UPDATED}.
              </p>
            </section>
          </div>

          {dealers.length > 0 && (
            <section className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h2 className="text-lg font-bold text-slate-900">{v.brand.name} dealers in Hyderabad</h2>
              <ul className="mt-3 grid sm:grid-cols-2 gap-3">
                {dealers.map((dl) => (
                  <li key={dl.name} className="rounded-xl border border-slate-100 p-3 text-sm">
                    <p className="font-semibold text-slate-800 capitalize">{dl.name.replace(/[-_]+/g, " ")}</p>
                    {dl.address && <p className="text-slate-500 text-xs mt-0.5">{dl.address}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {similar.length > 0 && (
            <section className="mt-6">
              <h2 className="text-lg font-bold text-slate-900 mb-3">Similar {BUCKET_LABEL[bucket].toLowerCase()}: on-road price in Hyderabad</h2>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                {similar.map((s) => (
                  <Link key={s.slug} href={`/${bucket}/${s.brand.slug}/${s.slug}/${CITY_SEGMENT}`}
                    className="bg-white rounded-xl border border-slate-100 hover:border-blue-300 p-4 transition-colors">
                    <p className="font-semibold text-slate-800 text-sm">{s.brand.name} {s.name}</p>
                    <p className="text-blue-700 font-bold text-sm mt-1">from {formatPrice(s.onRoad)} on-road</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h2 className="text-lg font-bold text-slate-900">{fullName} Hyderabad price: FAQs</h2>
            <div className="mt-3 divide-y divide-slate-100">
              {faqs.map((f) => (
                <div key={f.question} className="py-3">
                  <h3 className="font-semibold text-slate-800 text-sm">{f.question}</h3>
                  <p className="text-sm text-slate-600 mt-1">{f.answer}</p>
                </div>
              ))}
            </div>
          </section>

          <p className="text-xs text-slate-400 mt-6">
            Prices are estimates for Hyderabad based on the manufacturer&apos;s ex-showroom price, Telangana life tax and typical
            registration and insurance costs. Dealers may charge extra for accessories, handling or extended warranty.{" "}
            <Link href="/hyderabad" className="underline hover:text-blue-700">All on-road prices in Hyderabad</Link>
          </p>
        </div>
      </div>
    </>
  );
}
