import Link from "next/link";
import { MapPin, ChevronRight, ArrowRight } from "lucide-react";

// The previous version listed invented dealers (names, addresses, phone numbers, ratings).
// Until real used-car dealer data exists, say so plainly and point to what does work.
export default function UsedCarDealersPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6">
          <Link href="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/used-cars" className="hover:text-slate-900">Used Cars</Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-900">Dealers</span>
        </nav>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
          <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Used car dealer listings are coming soon</h1>
          <p className="text-slate-600 text-sm mb-6">
            We&apos;re onboarding used car dealers. In the meantime you can browse used cars or find a new car dealer.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/used-cars/explore" className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm rounded-xl transition-all">
              Browse used cars <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/dealers" className="inline-flex items-center justify-center gap-2 h-11 px-6 border border-slate-200 hover:border-blue-300 text-slate-700 font-semibold text-sm rounded-xl transition-all">
              New car dealers
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
