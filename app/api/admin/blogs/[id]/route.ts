import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { pingIndexNow } from "@/lib/indexnow";
import { revalidatePath } from "next/cache";
import { isScheduled, resolvePublishedAt } from "@/lib/content";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const blog = await prisma.blog.findUnique({ where: { id } });
  if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(blog);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const { title, excerpt, content, coverImage, coverFileId, author, tags, type, vehicleId, status, publishedAt } = body;
  const existing = await prisma.blog.findUnique({ where: { id }, select: { publishedAt: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const blog = await prisma.blog.update({
    where: { id },
    data: {
      title, excerpt, content, coverImage, coverFileId, author,
      tags: tags || [], type, vehicleId, status,
      publishedAt: resolvePublishedAt(status, publishedAt, existing.publishedAt),
    },
  });
  // Live now -> refresh pages and tell search engines. Scheduled -> the publish-scheduled cron does it at publishedAt.
  if (blog.status === "PUBLISHED" && !isScheduled(blog)) {
    revalidatePath(`/blog/${blog.slug}`); revalidatePath("/blog"); revalidatePath("/sitemap.xml"); revalidatePath("/feed.xml");
    pingIndexNow([`/blog/${blog.slug}`]).catch(() => {});
    await prisma.blog.update({ where: { id: blog.id }, data: { indexedAt: new Date() } }).catch(() => {});
  }
  return NextResponse.json(blog);
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.blog.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
