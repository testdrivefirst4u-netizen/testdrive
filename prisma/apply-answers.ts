// One-off content update (Dec 2026):
//  1. adds the quick answer and FAQs from article-answers-data.ts to news/blog articles
//  2. retires AI-written vehicle FAQs/overviews that contradicted our own prices (the page now builds
//     its answers from live data), after saving the old text to a backup file. FAQs are switched off, not deleted.
// Safe to run again. Dry run by default.
// Usage: npx tsx --env-file .env prisma/apply-answers.ts <backup-file.json> [--apply]
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";
import { withAnswers, hasAnswers, articleFaqs } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { ANSWERS } from "./article-answers-data";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const BACKUP = process.argv[2];
if (!BACKUP || BACKUP.startsWith("--")) throw new Error("Give a backup file path as the first argument");

async function main() {
  const used = new Set<string>();
  let updated = 0;
  for (const kind of ["news", "blog"] as const) {
    const table = kind === "news" ? prisma.news : (prisma.blog as unknown as typeof prisma.news);
    for (const r of await table.findMany({ where: { status: "PUBLISHED" }, select: { id: true, slug: true, content: true } })) {
      const x = ANSWERS[r.slug];
      if (!x) { console.log("no answers written for", r.slug); continue; }
      used.add(r.slug);
      if (hasAnswers(r.content)) continue;
      const html = withAnswers(r.content, x.a, x.f.map(([question, answer]) => ({ question, answer })));
      const back = articleFaqs(sanitizeArticleHtml(html));
      if (back.length !== x.f.length || back.some((f, i) => f.question !== x.f[i][0] || f.answer !== x.f[i][1])) throw new Error(`FAQ round trip failed: ${r.slug}`);
      if (APPLY) await table.update({ where: { id: r.id }, data: { content: html } });
      updated++;
    }
  }
  for (const s of Object.keys(ANSWERS)) if (!used.has(s)) console.log("no published article for", s);
  console.log(`${APPLY ? "updated" : "would update"} ${updated} articles`);

  const vs = await prisma.vehicle.findMany({
    where: { faqs: { some: { isActive: true } } },
    include: { faqs: { where: { isActive: true } }, seo: true, variants: { where: { status: "PUBLISHED" } } },
  });
  if (!vs.length) return;
  if (APPLY) fs.writeFileSync(BACKUP, JSON.stringify(vs.map(({ id, slug, overview, description, faqs, seo, variants }) => ({ id, slug, overview, description, faqs, seo, variants: variants.filter((v) => !v.priceMin) })), null, 1));
  for (const v of vs) {
    // Placeholder trims without a real price, on models whose official variants are already listed
    const fake = v.variants.some((x) => x.priceMin) ? v.variants.filter((x) => !x.priceMin) : [];
    console.log(`${v.slug}: ${v.faqs.length} old FAQs, ${fake.length} unpriced variants (${fake.map((x) => `${x.name} ${x.priceDisplay}`).join(", ")})`);
    if (!APPLY) continue;
    await prisma.faq.updateMany({ where: { id: { in: v.faqs.map((f) => f.id) } }, data: { isActive: false } });
    await prisma.vehicle.update({ where: { id: v.id }, data: { overview: null, description: null } });
    if (v.seo) await prisma.seo.update({ where: { id: v.seo.id }, data: { metaTitle: null, metaDescription: null } });
    if (fake.length) await prisma.variant.updateMany({ where: { id: { in: fake.map((x) => x.id) } }, data: { status: "DRAFT" } });
  }
}
main().then(() => 0, (e) => { console.error(e); return 1; }).then(async (c) => { await prisma.$disconnect(); process.exit(c); });
