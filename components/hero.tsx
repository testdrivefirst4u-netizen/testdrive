"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SmartSearch, type SearchCategory } from "@/components/smart-search";
import { YEAR } from "@/lib/year";
import {
  Car, Bike, PlugZap, Truck, ArrowRight, Sparkles,
  Shield, Users, Award, Zap, ChevronRight,
} from "lucide-react";

/* -- Banner slide config ----------------------------------- */

const SLIDES = [
  {
    cat: "CAR" as const,
    bg: "from-[#030d22] via-[#071638] to-[#040e27]",
    glow: "from-blue-700/30 via-blue-600/10 to-transparent",
    ring: "border-blue-500/10",
    accent: "text-blue-300/[0.07]",
    Icon: Car,
    stat: "500+ Car Models",
    dot: "bg-blue-500",
  },
  {
    cat: "BIKE" as const,
    bg: "from-[#1c0700] via-[#2f0f00] to-[#120400]",
    glow: "from-orange-700/30 via-orange-600/10 to-transparent",
    ring: "border-orange-500/10",
    accent: "text-orange-300/[0.07]",
    Icon: Bike,
    stat: "300+ Bike Models",
    dot: "bg-orange-500",
  },
  {
    cat: "EV" as const,
    bg: "from-[#001a0e] via-[#003318] to-[#00120a]",
    glow: "from-teal-700/30 via-teal-600/10 to-transparent",
    ring: "border-teal-500/10",
    accent: "text-teal-300/[0.07]",
    Icon: PlugZap,
    stat: "100+ EV Models",
    dot: "bg-teal-500",
  },
  {
    cat: "COMMERCIAL" as const,
    bg: "from-[#0b0320] via-[#160840] to-[#080218]",
    glow: "from-purple-700/30 via-purple-600/10 to-transparent",
    ring: "border-purple-500/10",
    accent: "text-purple-300/[0.07]",
    Icon: Truck,
    stat: "200+ Commercial Models",
    dot: "bg-purple-500",
  },
] as const;

/* -- Per-category data ------------------------------------- */

const CATEGORY_DATA = {
  CAR: {
    label: "Cars",
    path: "/cars",
    budgets: [
      { label: "Under Rs5L",  href: "/cars?priceMax=5"              },
      { label: "Rs5-10L",     href: "/cars?priceMin=5&priceMax=10"  },
      { label: "Rs10-20L",    href: "/cars?priceMin=10&priceMax=20" },
      { label: "Rs20-50L",    href: "/cars?priceMin=20&priceMax=50" },
      { label: "Above Rs50L", href: "/cars?priceMin=50"             },
    ],
    brands: [
      { label: "Maruti",   slug: "maruti-suzuki" },
      { label: "Tata",     slug: "tata"          },
      { label: "Hyundai",  slug: "hyundai"       },
      { label: "Mahindra", slug: "mahindra"      },
      { label: "Kia",      slug: "kia"           },
      { label: "Honda",    slug: "honda"         },
    ],
    trending: ["Tata Nexon", "Hyundai Creta", "Maruti Fronx", "Mahindra XUV 3XO", "Tata Punch"],
    quickLinks: [
      { label: "Upcoming Cars", href: "/cars?upcoming=true" },
      { label: "Latest Offers", href: "/offers"             },
      { label: "New Launches",  href: "/new-car-launches"   },
    ],
    placeholder: "Search Tata Nexon, Hyundai Creta...",
    headline: "Cars",
    sub: "Compare prices, specs & reviews of new cars",
  },
  BIKE: {
    label: "Bikes",
    path: "/bikes",
    budgets: [
      { label: "Under Rs1L", href: "/bikes?priceMax=1"             },
      { label: "Rs1-2L",     href: "/bikes?priceMin=1&priceMax=2"  },
      { label: "Rs2-3L",     href: "/bikes?priceMin=2&priceMax=3"  },
      { label: "Above Rs3L", href: "/bikes?priceMin=3"             },
    ],
    brands: [
      { label: "Hero",   slug: "hero"          },
      { label: "Honda",  slug: "honda"         },
      { label: "Yamaha", slug: "yamaha"        },
      { label: "TVS",    slug: "tvs"           },
      { label: "Bajaj",  slug: "bajaj"         },
      { label: "RE",     slug: "royal-enfield" },
    ],
    trending: ["Royal Enfield Hunter 350", "TVS Apache RTR 160", "Hero Xtreme 125R", "Bajaj Pulsar N160", "Yamaha R15 V4"],
    quickLinks: [
      { label: "Upcoming Bikes",    href: "/bikes?upcoming=true"    },
      { label: "Electric Scooters", href: "/bikes?bodyType=Scooter" },
      { label: "Latest Offers",     href: "/offers"                 },
    ],
    placeholder: "Search Royal Enfield, TVS Apache...",
    headline: "Bikes",
    sub: "Explore bikes & scooters - commuters to superbikes",
  },
  EV: {
    label: "Electric",
    path: "/ev",
    budgets: [
      { label: "Under Rs10L", href: "/ev?priceMax=10"             },
      { label: "Rs10-20L",    href: "/ev?priceMin=10&priceMax=20" },
      { label: "Rs20-40L",    href: "/ev?priceMin=20&priceMax=40" },
      { label: "Above Rs40L", href: "/ev?priceMin=40"             },
    ],
    brands: [
      { label: "Tata",     slug: "tata"         },
      { label: "MG",       slug: "mg"           },
      { label: "Mahindra", slug: "mahindra"     },
      { label: "Hyundai",  slug: "hyundai"      },
      { label: "Ola",      slug: "ola-electric" },
      { label: "Ather",    slug: "ather-energy" },
    ],
    trending: ["Tata Curvv EV", "Tata Nexon EV", "MG Windsor EV", "Mahindra BE 6", "Hyundai Creta Electric"],
    quickLinks: [
      { label: "Best Range EVs",  href: "/ev?sort=range"           },
      { label: "Budget EVs",      href: "/ev?priceMax=15"          },
      { label: "Fast Charging",   href: "/ev?filter=fast-charging" },
    ],
    placeholder: "Search Tata Nexon EV, MG Windsor...",
    headline: "Electric",
    sub: "Electric cars, bikes & scooters available in India",
  },
  COMMERCIAL: {
    label: "Commercial",
    path: "/commercial",
    budgets: [
      { label: "Under Rs8L",  href: "/commercial?priceMax=8"               },
      { label: "Rs8-15L",     href: "/commercial?priceMin=8&priceMax=15"   },
      { label: "Rs15-25L",    href: "/commercial?priceMin=15&priceMax=25"  },
      { label: "Above Rs25L", href: "/commercial?priceMin=25"              },
    ],
    brands: [
      { label: "Tata",         slug: "tata"          },
      { label: "Mahindra",     slug: "mahindra"      },
      { label: "Ashok Leyland",slug: "ashok-leyland" },
      { label: "Eicher",       slug: "eicher"        },
    ],
    trending: ["Ashok Leyland Dost", "Tata Ace EV", "Mahindra Bolero Pickup", "Eicher Pro Series", "Ashok Leyland Partner"],
    quickLinks: [
      { label: "Mini Trucks",    href: "/commercial?bodyType=Mini+Truck" },
      { label: "Pickups",        href: "/commercial?bodyType=Pickup"      },
      { label: "Cargo Vehicles", href: "/commercial?bodyType=Cargo"       },
    ],
    placeholder: "Search Tata Ace, Eicher trucks...",
    headline: "Commercial",
    sub: "Mini trucks, pickups & cargo vehicles for every business",
  },
} as const;

const TABS = [
  { key: "CAR"        as const, label: "Cars",       Icon: Car,     activeRing: "ring-blue-500/40"   },
  { key: "BIKE"       as const, label: "Bikes",      Icon: Bike,    activeRing: "ring-orange-500/40" },
  { key: "EV"         as const, label: "Electric",   Icon: PlugZap, activeRing: "ring-teal-500/40"   },
  { key: "COMMERCIAL" as const, label: "Commercial", Icon: Truck,   activeRing: "ring-purple-500/40" },
];

const STATS = [
  { Icon: Car,    value: "Compare", label: "prices & specs"     },
  { Icon: Award,  value: "Explore", label: "top brands"         },
  { Icon: Users,  value: "Book",    label: "a test drive"       },
  { Icon: Shield, value: "Find",    label: "authorised dealers" },
];

const HEADLINE_MAIN: Record<SearchCategory, string> = {
  CAR:        "Find Your Perfect",
  BIKE:       "Your Perfect Ride",
  EV:         "Drive Green Zero",
  COMMERCIAL: "Your Business Fleet",
};

const HEADLINE_ACCENT: Record<SearchCategory, string> = {
  CAR:        "Car",
  BIKE:       "Awaits",
  EV:         "Emission",
  COMMERCIAL: "Partner",
};

/* -- Main Component ---------------------------------------- */

/** Hero background: art-directed <picture> when a mobile image exists, so each device downloads only its own image. */
function HeroBg({ desktop, mobile, priority }: { desktop: string; mobile?: string; priority: boolean }) {
  if (!mobile) return <Image src={desktop} alt="" fill className="object-cover" sizes="100vw" priority={priority} />;
  const common = { alt: "", fill: true, sizes: "100vw", priority } as const;
  const { props: { srcSet: desktopSet } } = getImageProps({ ...common, src: desktop });
  const { props: { srcSet: mobileSet, ...img } } = getImageProps({ ...common, src: mobile });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSet} />
      <source media="(max-width: 767px)" srcSet={mobileSet} />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...img} className="object-cover" />
    </picture>
  );
}

export function Hero({ slideBgs = {} }: { slideBgs?: Record<string, { desktop: string; mobile?: string }> }) {
  const [activeIdx, setActiveIdx]       = useState(0);
  const [activeCategory, setActiveCat] = useState<SearchCategory>("CAR");
  const [isPaused, setIsPaused]        = useState(false);
  const intervalRef                     = useRef<ReturnType<typeof setInterval> | null>(null);
  const router                          = useRouter();

  const data = CATEGORY_DATA[activeCategory];

  const startInterval = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % SLIDES.length;
        setActiveCat(SLIDES[next].cat);
        return next;
      });
    }, 5000);
  }, []);

  useEffect(() => {
    if (!isPaused) {
      startInterval();
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, startInterval]);

  function goTo(idx: number) {
    setActiveIdx(idx);
    setActiveCat(SLIDES[idx].cat);
    startInterval();
  }

  function selectCategory(cat: SearchCategory) {
    const idx = SLIDES.findIndex((s) => s.cat === cat);
    goTo(idx);
  }

  const slide = SLIDES[activeIdx];
  const hasPhoto = Boolean(slideBgs[slide.cat]);

  return (
    <section
      className="relative overflow-hidden bg-slate-950"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background slides */}
      <div className="absolute inset-0" aria-hidden>
        {SLIDES.map((s, i) => {
          const BgIcon = s.Icon;
          const bgImg = slideBgs[s.cat];
          return (
            <div
              key={s.cat}
              className={`absolute inset-0 ${bgImg ? "" : `bg-gradient-to-br ${s.bg}`} transition-opacity duration-1000 ease-in-out ${
                i === activeIdx ? "opacity-100" : "opacity-0"
              }`}
            >
              {bgImg ? (
                <>
                  <div className={`absolute inset-0 transition-transform duration-[6000ms] ease-out ${i === activeIdx ? "scale-105" : "scale-100"}`}>
                    <HeroBg desktop={bgImg.desktop} mobile={bgImg.mobile} priority={i === 0} />
                  </div>
                  {/* Readable text on the left, photo left clear on the right */}
                  <div className="absolute inset-0 bg-slate-950/60 md:bg-transparent md:bg-gradient-to-r md:from-slate-950/90 md:via-slate-950/60 md:to-slate-950/5" />
                  <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-slate-950/80 to-transparent" />
                </>
              ) : (
                <>
                  <div className="absolute inset-0 bg-grid" />
                  <div className={`absolute -top-40 left-[15%] w-[700px] h-[700px] bg-gradient-to-b ${s.glow} rounded-full blur-3xl`} />
                  <div className={`absolute bottom-0 right-0 w-[500px] h-[400px] bg-gradient-to-tl ${s.glow} rounded-full blur-3xl translate-y-1/3`} />
                  <div className={`absolute right-[4%] top-1/2 -translate-y-1/2 w-[480px] h-[480px] border ${s.ring} rounded-full hidden xl:block`} />
                  <div className={`absolute right-[4%] top-1/2 -translate-y-1/2 w-[340px] h-[340px] border ${s.ring} rounded-full hidden xl:block`} />
                  <BgIcon className={`absolute right-[3%] top-1/2 -translate-y-1/2 w-72 h-72 xl:w-96 xl:h-96 ${s.accent} hidden lg:block`} />
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Announcement bar */}
      <div className="relative z-10 bg-blue-700/80 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-center gap-3">
          <Sparkles className="w-3.5 h-3.5 text-blue-200 shrink-0" />
          <p className="text-xs text-blue-100 font-medium truncate">
            <span className="font-bold text-white">New {YEAR} Models</span>{" "}
            are live &mdash; Compare prices &amp; book test drives
          </p>
          <Link
            href="/new-car-launches"
            className="hidden sm:flex items-center gap-1 text-xs text-white/90 hover:text-white font-bold whitespace-nowrap transition-colors shrink-0"
          >
            Explore <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24 min-h-[520px] lg:min-h-[600px] flex items-center">
        <div className="w-full max-w-[620px] space-y-5 sm:space-y-6">

          {/* Eyebrow */}
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/15 text-white/85 rounded-full pl-1.5 pr-3.5 py-1 text-[11px] sm:text-xs font-semibold">
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600">
              <Zap className="w-3 h-3 fill-white text-white" />
            </span>
            Compare &middot; Research &middot; Test Drive
          </div>

          {/* Headline */}
          <div>
            <h1 className="text-[2.1rem] sm:text-5xl xl:text-[3.5rem] font-extrabold text-white leading-[1.05] tracking-tight [text-shadow:0_2px_24px_rgba(0,0,0,0.35)]">
              {HEADLINE_MAIN[activeCategory]}{" "}
              <span className="text-gradient-blue">{HEADLINE_ACCENT[activeCategory]}</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/75 max-w-md leading-relaxed">
              {data.sub}
            </p>
          </div>

          {/* Search card with category tabs */}
          <div className="bg-white rounded-3xl shadow-2xl shadow-black/40 ring-1 ring-black/5">

            {/* Segmented category tabs */}
            <div role="tablist" aria-label="Vehicle category" className="flex p-1.5 gap-1 bg-slate-100/80 rounded-t-3xl border-b border-slate-200/70">
              {TABS.map((tab) => {
                const active = activeCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectCategory(tab.key)}
                    className={`flex-1 flex items-center justify-center gap-1.5 h-10 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                      active
                        ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                    }`}
                  >
                    <tab.Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-700" : "text-slate-400"}`} />
                    <span className={tab.key === "COMMERCIAL" ? "hidden xs:inline" : ""}>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 sm:p-4 space-y-3">
              {/* Search input + button */}
              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <SmartSearch
                    category={activeCategory}
                    searchPath={data.path}
                    placeholder={data.placeholder}
                    trending={data.trending}
                    variant="hero"
                  />
                </div>
                <button
                  onClick={() => router.push(data.path)}
                  aria-label="Search"
                  className="h-[46px] px-4 sm:px-6 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm rounded-xl shrink-0 flex items-center gap-1.5 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-95"
                >
                  <span className="hidden sm:inline">Search</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Budget */}
              <div className="flex items-center gap-2">
                <span className="w-14 text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Budget</span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {data.budgets.map((b) => (
                    <Link
                      key={b.href}
                      href={b.href}
                      className="text-xs text-slate-700 font-semibold bg-white hover:bg-blue-700 hover:text-white border border-slate-200 hover:border-blue-700 px-3 py-1.5 rounded-full transition-colors shrink-0 whitespace-nowrap"
                    >
                      {b.label.replace(/Rs/g, "₹")}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Brands */}
              <div className="flex items-center gap-2">
                <span className="w-14 text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Brand</span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  {data.brands.map((b) => (
                    <Link
                      key={b.slug}
                      href={`${data.path}?brand=${b.slug}`}
                      className="text-xs text-slate-700 font-semibold bg-slate-50 hover:bg-blue-50 hover:text-blue-800 border border-slate-200 hover:border-blue-200 px-3 py-1.5 rounded-full transition-colors shrink-0 whitespace-nowrap"
                    >
                      {b.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick links footer */}
            <div className="flex items-center gap-x-4 gap-y-1 flex-wrap px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 rounded-b-3xl">
              {data.quickLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-xs text-blue-700 hover:text-blue-900 font-semibold flex items-center gap-0.5 whitespace-nowrap transition-colors"
                >
                  {l.label}
                  <ChevronRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          </div>

          {/* Trust row */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-6 gap-y-3">
            {STATS.map((s) => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-white/10 border border-white/15 backdrop-blur-md shrink-0">
                  <s.Icon className="w-4 h-4 text-blue-300" />
                </span>
                <span className="leading-tight">
                  <span className="block text-white font-bold text-sm">{s.value}</span>
                  <span className="block text-white/60 text-[11px]">{s.label}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Slide indicator dots */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 rounded-full bg-black/25 backdrop-blur-md px-3 py-2">
        {SLIDES.map((s, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            aria-label={`Show ${CATEGORY_DATA[s.cat].label}`}
            className={`rounded-full transition-all duration-300 ${
              i === activeIdx ? `w-6 h-1.5 ${s.dot}` : "w-1.5 h-1.5 bg-white/40 hover:bg-white/70"
            }`}
          />
        ))}
      </div>

      {/* Auto-progress bar */}
      {!isPaused && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 z-20 overflow-hidden">
          <div
            key={`pb-${activeIdx}`}
            className={`h-full ${slide.dot} opacity-70`}
            style={{ animation: "hero-progress 5s linear forwards" }}
          />
        </div>
      )}

      <style>{`
        @keyframes hero-progress {
          from { width: 0%; }
          to   { width: 100%; }
        }
      `}</style>
    </section>
  );
}
