"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronRight, Car, Bike, PlugZap, Truck } from "lucide-react";

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  count: number;
}

interface Props {
  cars:       BrandItem[];
  bikes:      BrandItem[];
  electric:   BrandItem[];
  commercial: BrandItem[];
}

const TABS = [
  {
    key:   "cars"       as const,
    label: "Cars",
    icon:  Car,
    href:  "/cars",
    activeBg:   "bg-blue-700 text-white shadow-lg shadow-blue-500/30",
    inactiveBg: "text-slate-600 hover:bg-blue-50 hover:text-blue-800",
    dot:   "bg-blue-700",
    eyebrow: "New Car Brands",
    viewAll: "/cars",
  },
  {
    key:   "bikes"      as const,
    label: "Bikes",
    icon:  Bike,
    href:  "/bikes",
    activeBg:   "bg-orange-500 text-white shadow-lg shadow-orange-500/30",
    inactiveBg: "text-slate-600 hover:bg-orange-50 hover:text-orange-600",
    dot:   "bg-orange-500",
    eyebrow: "Two Wheeler Brands",
    viewAll: "/bikes",
  },
  {
    key:   "electric"   as const,
    label: "Electric",
    icon:  PlugZap,
    href:  "/ev",
    activeBg:   "bg-teal-600 text-white shadow-lg shadow-teal-500/30",
    inactiveBg: "text-slate-600 hover:bg-teal-50 hover:text-teal-600",
    dot:   "bg-teal-600",
    eyebrow: "EV Brands",
    viewAll: "/ev",
  },
  {
    key:   "commercial" as const,
    label: "Commercial",
    icon:  Truck,
    href:  "/commercial",
    activeBg:   "bg-purple-600 text-white shadow-lg shadow-purple-500/30",
    inactiveBg: "text-slate-600 hover:bg-purple-50 hover:text-purple-600",
    dot:   "bg-purple-600",
    eyebrow: "Commercial Brands",
    viewAll: "/commercial",
  },
] as const;

type TabKey = "cars" | "bikes" | "electric" | "commercial";

const VISIBLE = 12; // divisible by 2, 3, 4 and 6 so the collapsed grid always ends on a full row

function BrandCard({ brand, href }: { brand: BrandItem; href: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 transition-all duration-200 hover:border-blue-300 hover:shadow-md hover:shadow-blue-900/5"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center">
        {brand.logo ? (
          <Image
            src={brand.logo}
            alt={`${brand.name} logo`}
            width={40}
            height={40}
            className="max-h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-110"
          />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-base font-extrabold text-blue-700">
            {brand.name[0]}
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold leading-tight text-slate-800 group-hover:text-blue-700">
          {brand.name}
        </span>
        {brand.count > 0 && (
          <span className="mt-0.5 block text-xs leading-none text-slate-400">
            {brand.count} model{brand.count !== 1 ? "s" : ""}
          </span>
        )}
      </span>
    </Link>
  );
}

export function BrandTabs({ cars, bikes, electric, commercial }: Props) {
  const [active, setActive] = useState<TabKey>("cars");
  const [expanded, setExpanded] = useState(false);

  const data: Record<TabKey, BrandItem[]> = { cars, bikes, electric, commercial };
  const tab = TABS.find((t) => t.key === active)!;
  // Biggest line-ups first; ties alphabetical.
  const brands = [...data[active]].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const shown = expanded ? brands : brands.slice(0, VISIBLE);
  const hidden = brands.length - shown.length;

  return (
    <section className="py-10 bg-white border-b border-slate-100">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
        {/* Header: title, tabs and view-all on one row */}
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-eyebrow mb-1">{tab.eyebrow}</p>
            <h2 className="section-title">Browse by Brand</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex min-w-0 gap-1 overflow-x-auto no-scrollbar rounded-xl bg-slate-100 p-1">
              {TABS.map((t) => {
                const isActive = t.key === active;
                return (
                  <button
                    key={t.key}
                    onClick={() => { setActive(t.key); setExpanded(false); }}
                    aria-pressed={isActive}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all ${
                      isActive ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <t.icon className={`h-4 w-4 ${isActive ? "text-blue-700" : ""}`} />
                    {t.label}
                    <span className="text-xs font-medium text-slate-400">{data[t.key].length}</span>
                  </button>
                );
              })}
            </div>
            <Link
              href={tab.viewAll}
              className="group hidden shrink-0 items-center gap-1 text-sm font-semibold text-blue-700 sm:flex"
            >
              View all
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {brands.length === 0 ? (
          <p className="py-10 text-center text-sm font-medium text-slate-400">No {tab.label.toLowerCase()} brands yet</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 xl:grid-cols-6">
              {shown.map((brand) => (
                <BrandCard key={brand.id} brand={brand} href={`${tab.viewAll}?brand=${brand.slug}`} />
              ))}
            </div>

            <div className="mt-4 flex items-center justify-center gap-4">
              {brands.length > VISIBLE && (
                <button
                  onClick={() => setExpanded((e) => !e)}
                  className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-700"
                >
                  {expanded ? "Show fewer" : `Show all ${brands.length} brands (+${hidden})`}
                </button>
              )}
              <Link href={tab.viewAll} className="text-sm font-semibold text-blue-700 sm:hidden">
                View all {tab.label.toLowerCase()} →
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
