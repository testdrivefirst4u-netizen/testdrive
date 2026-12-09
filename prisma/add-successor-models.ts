// Creates listings for models that replaced discontinued ones, copying brand/category/body type
// from the predecessor. Created as DRAFT; publish after the OEM import fills them.
// Usage: npx tsx --env-file .env prisma/add-successor-models.ts [--apply] [--publish]
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const PUBLISH = process.argv.includes("--publish");

const NEW = [
  { slug: "tata-aeris", name: "Aeris", from: "tata-tigor" },
  { slug: "mahindra-xuv-7xo", name: "XUV 7XO", from: "mahindra-xuv700" },
  { slug: "mg-majestor", name: "Majestor", from: "mg-gloster" },
  { slug: "bmw-m340i", name: "M340i", from: "bmw-3-series-lwb" },
  { slug: "volkswagen-tayron", name: "Tayron", from: "volkswagen-tiguan-r-line" },
];

(async () => {
  if (PUBLISH) {
    const r = await prisma.vehicle.updateMany({ where: { slug: { in: NEW.map((n) => n.slug) }, status: "DRAFT", featuredImage: { not: null } }, data: { status: "PUBLISHED" } });
    console.log(`published ${r.count}`);
    return;
  }
  for (const n of NEW) {
    const exists = await prisma.vehicle.findUnique({ where: { slug: n.slug }, select: { id: true } });
    if (exists) { console.log(`skip ${n.slug}: already exists`); continue; }
    const p = await prisma.vehicle.findUnique({ where: { slug: n.from } });
    if (!p) { console.log(`!! predecessor ${n.from} missing`); continue; }
    const data = {
      name: n.name, slug: n.slug, brandId: p.brandId, categoryId: p.categoryId, type: p.type,
      bodyType: p.bodyType, segment: p.segment, isElectric: p.isElectric, isNew: true,
      availabilityStatus: "available", status: "DRAFT" as const,
    };
    console.log(APPLY ? "create" : "would create", n.slug, `(from ${n.from}, ${p.type}, ${p.bodyType ?? "-"})`);
    if (APPLY) await prisma.vehicle.create({ data });
  }
})().finally(() => prisma.$disconnect());
