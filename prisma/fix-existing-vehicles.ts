// One-off clean-up of the 20 vehicles that existed before the catalogue import.
// Dry run by default; --apply writes. Writes a backup of every touched record first.
//   npx tsx --env-file .env prisma/fix-existing-vehicles.ts [--apply]
import { writeFileSync } from "fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const lakh = (n: number) => Math.round(n * 100000);
const fmt = (min: number, max: number) =>
  min === max ? `₹${(min / 1e5).toFixed(2)} Lakh` : `₹${(min / 1e5).toFixed(2)} - ₹${(max / 1e5).toFixed(2)} Lakh`;

type Fix = {
  name?: string;
  type?: "EV";
  isElectric?: boolean;
  bodyType?: string;
  category?: string;            // category name
  price?: [number, number];     // lakh, ex-showroom
};

// Keyed by slug (slugs are NOT changed, so existing URLs keep working).
const FIXES: Record<string, Fix> = {
  // Wrong price (was ₹10–15 L) and generic "Cars" category.
  "hyundai-exter":          { category: "SUV", bodyType: "SUV", price: [6.0, 10.5] },
  // EVs entered as CAR, so they never appeared on /ev. Prices corrected to launch ex-showroom.
  "hyundai-creta-electric": { name: "Creta Electric", type: "EV", isElectric: true, category: "Electric Car", price: [17.99, 24.38] },
  "hyundai-ioniq-5":        { name: "IONIQ 5", type: "EV", isElectric: true, category: "Electric Car", price: [46.05, 46.05] },
  "maruti-suzuki-e-vitara": { name: "e Vitara", type: "EV", isElectric: true, category: "Electric Car" },
  // Generic "Cars" category.
  "hyundai-alcazar":        { category: "SUV" },
  "hyundai-grand-i10-nios": { category: "Hatchback" },
  // Name casing / hyphens.
  "hyundai-i20":            { name: "i20" },
  "maruti-suzuki-invicto":  { name: "Invicto" },
  "maruti-suzuki-baleno":   { name: "Baleno" },
  "creta-n-line":           { name: "Creta N Line" },
  "maruti-suzuki-fronx":    { name: "Fronx" },
  "maruti-suzuki-grand-vitara": { name: "Grand Vitara" },
  "maruti-suzuki-jimny":    { name: "Jimny" },
  "hyundai-venue-n-line":   { name: "Venue N Line" },
};

async function main() {
  const categories = new Map((await prisma.category.findMany({ select: { id: true, name: true } })).map((c) => [c.name, c.id]));
  const backup: unknown[] = [];

  for (const [slug, fix] of Object.entries(FIXES)) {
    const v = await prisma.vehicle.findFirst({
      where: { slug },
      select: { id: true, name: true, type: true, isElectric: true, bodyType: true, categoryId: true, priceMin: true, priceMax: true, priceDisplay: true },
    });
    if (!v) { console.log(`skip ${slug}: not found`); continue; }

    const data: Record<string, unknown> = {};
    if (fix.name && fix.name !== v.name) data.name = fix.name;
    if (fix.type && fix.type !== v.type) data.type = fix.type;
    if (fix.isElectric !== undefined && fix.isElectric !== v.isElectric) data.isElectric = fix.isElectric;
    if (fix.bodyType && fix.bodyType !== v.bodyType) data.bodyType = fix.bodyType;
    if (fix.category) {
      const id = categories.get(fix.category);
      if (!id) throw new Error(`Category "${fix.category}" does not exist`);
      if (id !== v.categoryId) data.categoryId = id;
    }
    if (fix.price) {
      const [min, max] = fix.price.map(lakh);
      if (min !== v.priceMin || max !== v.priceMax) Object.assign(data, { priceMin: min, priceMax: max, priceDisplay: fmt(min, max) });
    }
    if (!Object.keys(data).length) { console.log(`ok   ${slug}`); continue; }

    console.log(`fix  ${slug}: ${JSON.stringify(data)}`);
    backup.push(v);
    if (APPLY) await prisma.vehicle.update({ where: { id: v.id }, data });
  }

  if (APPLY && backup.length) {
    const file = `prisma/data/fix-existing-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, JSON.stringify(backup, null, 2));
    console.log(`\nApplied ${backup.length} fixes. Previous values saved to ${file}`);
  } else {
    console.log(`\nDry run: ${backup.length} records would change. Re-run with --apply.`);
  }
}

main().finally(() => prisma.$disconnect());
