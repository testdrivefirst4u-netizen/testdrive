import type { Metadata } from "next";
import Link from "next/link";
import { Car, Users, Award, Shield, TrendingUp, MapPin, ChevronRight, HeartHandshake } from "lucide-react";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "About Us",
  description: "TestDriveFirst is a Hyderabad-based site to compare prices and specs of new cars, bikes, EVs and commercial vehicles, check on-road prices and book test drives.",
  canonicalPath: "/about",
});

const FAQS = [
  { question: "What is TestDriveFirst?", answer: "TestDriveFirst is a website for researching new vehicles in India. You can compare cars, bikes, scooters, electric vehicles and commercial vehicles, see on-road prices in Hyderabad, calculate EMIs and book test drives. It is run by Broaddcast Technologies." },
  { question: "How does TestDriveFirst work out on-road prices in Hyderabad?", answer: "We start with the ex-showroom price and add Telangana life tax for that price band, registration, the road safety cess and insurance. Tax follows the state's published rates. Registration and insurance are typical amounts, so the total is an estimate and your dealer's quote may differ." },
  { question: "Does TestDriveFirst sell vehicles?", answer: "No. You buy from a dealer. We help you compare and send your test drive or offer request to dealers." },
  { question: "Are the prices final?", answer: "No. Manufacturers change prices often, and city prices vary. Always ask the dealer for an itemised written quote before you pay." },
];

const jsonLd = [breadcrumbJsonLd([{ name: "Home", url: "/" }, { name: "About", url: "/about" }]), faqJsonLd(FAQS)];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <nav className="flex items-center justify-center gap-1.5 text-xs text-blue-300 mb-8">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white">About Us</span>
          </nav>
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-900/50">
            <Car className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold mb-4">About TestDriveFirst</h1>
          <p className="text-blue-200 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            TestDriveFirst is a vehicle research site based in Hyderabad, India. Compare prices and specifications of new cars, bikes, scooters, electric and commercial vehicles, check on-road prices in Hyderabad, and book a test drive.
          </p>
        </div>
      </div>

      {/* What you can do */}
      <div className="bg-slate-50 border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 sm:grid-cols-4 gap-6">
          {[
            { Icon: Car,      label: "Explore new vehicles"   },
            { Icon: Award,    label: "Compare prices & specs" },
            { Icon: MapPin,   label: "Find dealers near you"  },
            { Icon: Users,    label: "Book a test drive"      },
          ].map(({ Icon, label }) => (
            <div key={label} className="text-center">
              <Icon className="w-6 h-6 text-blue-700 mx-auto mb-2" />
              <p className="text-sm sm:text-base font-bold text-slate-900">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Story */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-16">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-blue-700 mb-3">Our Story</p>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Making vehicle buying easy for every Indian</h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-4">
              Buying a vehicle in India can be confusing. The price in the advert is not the price you pay, and comparing models means opening a dozen tabs. TestDriveFirst puts prices, variants, specifications and running news in one place.
            </p>
            <p className="text-slate-500 text-sm leading-relaxed">
              The site is run by Broaddcast Technologies. We focus on Hyderabad and Telangana, where we publish an estimated on-road price for each new car, bike, scooter and electric vehicle we list, broken down into tax, registration and insurance.
            </p>
          </div>
          <div className="space-y-4">
            {[
              { Icon: Shield,        title: "Prices explained",       desc: "We show ex-showroom prices, and break down the estimated on-road price in Hyderabad." },
              { Icon: TrendingUp,    title: "News with sources",      desc: "Our news stories and sales reports list the sources they are based on." },
              { Icon: HeartHandshake,title: "Try before you buy",     desc: "Shortlist, compare and book a test drive before you pay a deposit." },
            ].map(({ Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-4 bg-slate-50 rounded-2xl p-5">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-blue-700" />
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900 mb-0.5">{title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Questions */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Common questions</h2>
          <div className="space-y-6">
            {FAQS.map((f) => (
              <div key={f.question}>
                <h3 className="font-bold text-slate-900 mb-1">{f.question}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
          <p className="text-slate-600 text-sm mt-6">
            Found a mistake? <Link href="/contact" className="text-blue-700 font-semibold hover:underline">Tell us</Link> and we will check it. See also{" "}
            <Link href="/hyderabad" className="text-blue-700 font-semibold hover:underline">all on-road prices in Hyderabad</Link>.
          </p>
        </section>

        {/* CTA */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-3xl p-8 sm:p-12 text-center text-white">
          <h3 className="text-2xl font-extrabold mb-2">Ready to find your dream vehicle?</h3>
          <p className="text-blue-200 text-sm mb-7">Compare prices and specs, and book your test drive today.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/cars" className="h-12 px-8 bg-white text-blue-700 font-bold text-sm rounded-xl hover:bg-blue-50 transition-all flex items-center justify-center gap-2">
              <Car className="w-4 h-4" /> Browse Cars
            </Link>
            <Link href="/test-drive" className="h-12 px-8 bg-blue-700/40 border border-blue-400/40 text-white font-bold text-sm rounded-xl hover:bg-blue-800/60 transition-all flex items-center justify-center">
              Book Test Drive
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
