import Link from "next/link";
import { MapPin, ChevronRight, Car, Search } from "lucide-react";
import prisma from "@/lib/prisma";

// Real partner dealerships from the database (previously a hard-coded list of made-up showrooms).
// Phone numbers and emails are deliberately not shown: enquiries go through the test-drive form,
// which routes the lead to the right dealer.
export const revalidate = 600;

type Props = { searchParams: Promise<{ brand?: string; city?: string; q?: string }> };

export default async function DealersPage({ searchParams }: Props) {
  const { brand = "", city = "", q = "" } = await searchParams;

  const dealers = await prisma.dealer.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, address: true, city: true, state: true, brand: { select: { name: true, slug: true } } },
    orderBy: [{ city: "asc" }, { name: "asc" }],
  }).catch(() => []);

  const cities = [...new Set(dealers.map((d) => d.city))].sort();
  const brands = [...new Map(dealers.map((d) => [d.brand.slug, d.brand.name])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const needle = q.trim().toLowerCase();
  const filtered = dealers.filter((d) =>
    (!brand || d.brand.slug === brand) &&
    (!city || d.city === city) &&
    (!needle || d.name.toLowerCase().includes(needle) || (d.address ?? "").toLowerCase().includes(needle)),
  );

  const href = (next: { brand?: string }) => {
    const p = new URLSearchParams();
    const b = next.brand ?? brand;
    if (b) p.set("brand", b);
    if (city) p.set("city", city);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/dealers?${s}` : "/dealers";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 text-white py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-1.5 text-xs text-blue-300 mb-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white">Find Dealers</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Find Partner Dealers</h1>
          <p className="text-blue-200 text-sm mb-7">Dealerships you can book a test drive with through us</p>

          <form method="get" action="/dealers" className="flex flex-col sm:flex-row gap-3">
            {brand && <input type="hidden" name="brand" value={brand} />}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" name="q" defaultValue={q} placeholder="Search by name or area…"
                className="w-full h-11 pl-10 pr-4 rounded-xl text-slate-900 text-sm outline-none border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all" />
            </div>
            <select name="city" defaultValue={city}
              className="h-11 px-4 rounded-xl text-slate-900 text-sm outline-none border border-slate-200 bg-white min-w-[160px] focus:border-blue-400 transition-all">
              <option value="">All cities</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <button type="submit" className="h-11 px-5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 transition-all">
              Search
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {brands.length > 1 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
            {[["", "All"] as [string, string], ...brands].map(([slug, name]) => (
              <Link key={slug || "all"} href={href({ brand: slug })}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                  brand === slug ? "bg-blue-700 text-white border-blue-700" : "bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-800"
                }`}>
                {name}
              </Link>
            ))}
          </div>
        )}

        <p className="text-sm text-slate-500 mb-4">
          {filtered.length} {filtered.length === 1 ? "dealer" : "dealers"}{city ? <> in <strong>{city}</strong></> : null}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.length === 0 ? (
            <div className="col-span-full text-center py-16">
              <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-semibold">No partner dealers found</p>
              <p className="text-xs text-slate-400 mt-1">Try a different city or brand, or contact us and we&apos;ll help.</p>
            </div>
          ) : filtered.map((d) => (
            <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <div className="bg-gradient-to-r from-blue-50 to-slate-50 px-5 pt-5 pb-3">
                <span className="inline-block text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full mb-2">{d.brand.name}</span>
                <h2 className="font-bold text-slate-900 text-sm leading-tight">{d.name}</h2>
              </div>
              <div className="px-5 py-4">
                <div className="flex items-start gap-2 text-xs text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                  <span>{[d.address, d.city, d.state].filter(Boolean).join(", ")}</span>
                </div>
              </div>
              <div className="px-5 pb-5">
                <Link href="/test-drive"
                  className="flex items-center justify-center gap-1.5 h-9 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-all">
                  <Car className="w-3.5 h-3.5" /> Book a Test Drive
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 bg-blue-700 rounded-2xl p-7 text-center text-white">
          <p className="font-bold text-lg mb-1">Can&apos;t find your city?</p>
          <p className="text-blue-200 text-sm mb-4">Contact us and we&apos;ll try to connect you with an authorised dealer.</p>
          <Link href="/contact"
            className="inline-flex items-center gap-2 h-11 px-6 bg-white text-blue-700 font-bold text-sm rounded-xl hover:bg-blue-50 transition-all">
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
