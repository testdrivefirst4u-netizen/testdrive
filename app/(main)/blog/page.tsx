import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Clock, ArrowRight, BookOpen, TrendingUp } from "lucide-react";
import prisma from "@/lib/prisma";
import { buildMetadata } from "@/lib/seo";
import { livePostWhere } from "@/lib/content";

export const metadata: Metadata = buildMetadata({
  title: "Auto Blog — Car Buying Guides, Tips & Advice | TestDriveFirst",
  description: "Read car buying guides, maintenance tips, EV advice, and automotive insights from the TestDriveFirst editorial team.",
  canonicalPath: "/blog",
});

const CATEGORIES = ["All", "Buying Guide", "EV", "Maintenance", "Finance", "Reviews", "News"];


export default async function BlogPage() {
  const dbPosts = await prisma.blog.findMany({
    where: livePostWhere(),
    orderBy: { publishedAt: "desc" },
    take: 12,
    select: { title: true, slug: true, excerpt: true, author: true, coverImage: true, publishedAt: true, tags: true },
  }).catch(() => []);

  const hasPosts = dbPosts.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-blue-900 text-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-1.5 text-xs text-blue-300 mb-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white">Blog</span>
          </nav>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-blue-700/50 border border-blue-500/30 rounded-2xl flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-200" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">TestDriveFirst Auto Blog</h1>
              <p className="text-blue-200 text-sm">Buying guides, tips, and automotive insights</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-8">
          {CATEGORIES.map((c) => (
            <span key={c}
              className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-semibold border cursor-pointer transition-all ${
                c === "All" ? "bg-blue-700 text-white border-blue-700" : "bg-white border-slate-200 text-slate-600 hover:border-blue-300"
              }`}>
              {c}
            </span>
          ))}
        </div>

        {hasPosts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {dbPosts.map((post) => (
              <Link key={post.slug} href={`/blog/${post.slug}`}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
                <div className="h-44 bg-gradient-to-br from-slate-100 to-blue-50 flex items-center justify-center">
                  {post.coverImage
                    ? <img src={post.coverImage} alt={post.title} className="w-full h-full object-cover" />
                    : <BookOpen className="w-10 h-10 text-slate-300" />
                  }
                </div>
                <div className="p-5">
                  <h2 className="font-bold text-slate-900 text-sm leading-snug mb-2 group-hover:text-blue-700 transition-colors line-clamp-2">{post.title}</h2>
                  {post.excerpt && <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">{post.excerpt}</p>}
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-50">
                    <span>{post.author || "TestDriveFirst Editorial"}</span>
                    {post.publishedAt && <span>{new Date(post.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 text-center py-16 px-6 mb-10">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">No articles yet</p>
            <p className="text-xs text-slate-500 mt-1">Buying guides and how-tos are on the way. Check back soon.</p>
          </div>
        )}

        {/* CTA */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-900 rounded-3xl p-7 text-center text-white">
          <p className="font-bold text-lg mb-1">Want us to cover a specific topic?</p>
          <p className="text-blue-200 text-sm mb-5">Send your suggestions — our editorial team reads every one.</p>
          <Link href="/contact"
            className="inline-flex items-center gap-2 h-11 px-6 bg-white text-blue-700 font-bold text-sm rounded-xl hover:bg-blue-50 transition-all">
            Suggest a Topic <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
