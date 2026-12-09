// Marks models no longer listed on the manufacturer's India site as discontinued.
// Usage: npx tsx --env-file .env prisma/mark-discontinued.ts [--apply]
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const SLUGS = [
  "tata-tigor", "mahindra-xuv700", "maruti-suzuki-ignis", "hyundai-tucson",
  "mg-gloster", "mg-hector-plus", "volkswagen-tiguan-r-line",
  "bmw-3-series-lwb", "bmw-z4", "bmw-i4", "bmw-ix",
  "mercedes-benz-eqa", "mercedes-benz-eqb", "audi-q8-e-tron", "volvo-ex40",
  "hero-motocorp-mavrick-440", "tvs-star-city-plus",
];

(async () => {
  const found = await prisma.vehicle.findMany({
    where: { slug: { in: SLUGS } },
    select: { slug: true, availabilityStatus: true, discontinuedDate: true, isPopular: true, isUpcoming: true, featured: true },
  });
  const missing = SLUGS.filter((s) => !found.some((f) => f.slug === s));
  console.log(`found ${found.length}/${SLUGS.length}`, missing.length ? { missing } : "");
  console.table(found);
  if (!APPLY) { console.log("Dry run. Re-run with --apply."); return; }
  const r = await prisma.vehicle.updateMany({
    where: { slug: { in: SLUGS } },
    data: { availabilityStatus: "discontinued", discontinuedDate: new Date(), isUpcoming: false, isPopular: false, featured: false },
  });
  console.log(`updated ${r.count}`);
})().finally(() => prisma.$disconnect());
