import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ArrowRight, Gauge } from "lucide-react";
import prisma from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { livePostWhere } from "@/lib/content";

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: "Car, Bike & EV Reviews",
  description: "Read reviews of cars, bikes and electric vehicles in India from the TestDriveFirst editorial team, with driving impressions, pros and cons.",
  canonicalPath: "/reviews",
});

export default async function ReviewsPage() {
  // Only real, published review posts from the CMS — no hard-coded reviews or ratings.
  const reviews = await prisma.blog.findMany({
    where: { ...livePostWhere(), type: "review" },
    orderBy: { publishedAt: "desc" },
    take: 24,
    select: { title: true, slug: true, excerpt: true, author: true, coverImage: true, publishedAt: true },
  }).catch(() => []);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-1.5 text-xs text-blue-300 mb-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white">Reviews</span>
          </nav>
          <h1 className="text-2xl sm:text-4xl font-extrabold mb-2">Vehicle Reviews</h1>
          <p className="text-blue-200 text-sm">Driving impressions, pros and cons from the TestDriveFirst editorial team.</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {reviews.map((r) => (
              <Link key={r.slug} href={`/blog/${r.slug}`}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
                <div className="h-44 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                  {r.coverImage
                    ? <img src={r.coverImage} alt={r.title} className="w-full h-full object-cover" />
                    : <Gauge className="w-12 h-12 text-slate-300" />}
                </div>
                <div className="p-5">
                  <h2 className="font-bold text-slate-900 text-sm leading-tight mb-2 group-hover:text-blue-700 transition-colors line-clamp-2">{r.title}</h2>
                  {r.excerpt && <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">{r.excerpt}</p>}
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-50">
                    <span>{r.author || "TestDriveFirst Editorial"}</span>
                    {r.publishedAt && <span>{new Date(r.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
            <p className="font-bold text-slate-900 mb-1">Reviews are coming soon</p>
            <p className="text-sm text-slate-500 mb-5">Meanwhile, compare prices and specs or read our latest articles.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/compare" className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm rounded-xl transition-all">
                Compare Vehicles <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/blog" className="inline-flex items-center justify-center gap-2 h-11 px-6 border-2 border-slate-200 hover:border-blue-400 text-slate-700 font-bold text-sm rounded-xl transition-all">
                Read the Blog
              </Link>
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-10 bg-gradient-to-r from-blue-700 to-blue-900 rounded-3xl p-7 text-center text-white">
          <p className="font-bold text-lg mb-1">Want a specific vehicle reviewed?</p>
          <p className="text-blue-200 text-sm mb-5">Tell us which model you&apos;d like us to cover next.</p>
          <Link href="/contact"
            className="inline-flex items-center gap-2 h-11 px-6 bg-white text-blue-700 font-bold text-sm rounded-xl hover:bg-blue-50 transition-all">
            Request a Review
          </Link>
        </div>
      </div>
    </div>
  );
}
