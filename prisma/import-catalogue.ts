/**
 * Import the India catalogue (prisma/data/india-catalogue.ts) into the database.
 *
 *   npx tsx --env-file .env prisma/import-catalogue.ts            # dry run: prints what would change
 *   npx tsx --env-file .env prisma/import-catalogue.ts --apply    # writes, as DRAFT
 *   npx tsx --env-file .env prisma/import-catalogue.ts --rollback prisma/data/import-log-XXXX.json
 *
 * Safe by design:
 *  - never updates or deletes an existing brand/vehicle (matched by slug), only creates missing ones;
 *  - every new vehicle is DRAFT, so nothing appears on the site until checked and published in admin;
 *  - every created id is written to an import log, which --rollback deletes again.
 */
import { PrismaClient, type VehicleType } from "@prisma/client";
import { readFileSync, writeFileSync } from "node:fs";
import { catalogue, brandMeta, type Section } from "./data/india-catalogue";

const prisma = new PrismaClient();
const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const rollbackIdx = args.indexOf("--rollback");

const slugify = (s: string) =>
  s.toLowerCase().replace(/\+/g, " plus ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function priceDisplay(minL: number, maxL: number): string {
  const fmt = (l: number) => (l >= 100 ? `${(l / 100).toFixed(2)} Crore` : `${l.toFixed(2)} Lakh`);
  if (minL === maxL) return `₹${fmt(minL)}`;
  if (minL >= 100 || maxL < 100) {
    const unit = maxL >= 100 ? "Crore" : "Lakh";
    const n = (l: number) => (unit === "Crore" ? (l / 100).toFixed(2) : l.toFixed(2));
    return `₹${n(minL)} - ₹${n(maxL)} ${unit}`;
  }
  return `₹${fmt(minL)} - ₹${fmt(maxL)}`;
}

async function rollback(file: string) {
  const log = JSON.parse(readFileSync(file, "utf8")) as { vehicles: string[]; brands: string[] };
  // Only remove records still in DRAFT — anything an admin has since published is left alone.
  const del = await prisma.vehicle.deleteMany({ where: { id: { in: log.vehicles }, status: "DRAFT" } });
  let brandsRemoved = 0;
  for (const id of log.brands) {
    const left = await prisma.vehicle.count({ where: { brandId: id } });
    if (left === 0) { await prisma.brand.delete({ where: { id } }); brandsRemoved++; }
  }
  console.log(`Rolled back: ${del.count} vehicles, ${brandsRemoved} brands.`);
}

async function main() {
  if (rollbackIdx >= 0) return rollback(args[rollbackIdx + 1]);

  const categories = new Map((await prisma.category.findMany()).map((c) => [c.name, c.id]));
  const brands = new Map((await prisma.brand.findMany()).map((b) => [b.slug, b.id]));
  const existingSlugs = new Set((await prisma.vehicle.findMany({ select: { slug: true } })).map((v) => v.slug));

  const created = { vehicles: [] as string[], brands: [] as string[] };
  const plan = { newBrands: [] as string[], newVehicles: 0, skipped: [] as string[], perSection: {} as Record<string, number> };
  const missingCategories = new Set<string>();

  for (const section of Object.keys(catalogue) as Section[]) {
    for (const [brandName, rows] of Object.entries(catalogue[section])) {
      if (!rows.length) continue;
      const brandSlug = slugify(brandName);
      let brandId = brands.get(brandSlug);
      if (!brandId) {
        plan.newBrands.push(brandName);
        if (APPLY) {
          const b = await prisma.brand.create({
            data: { name: brandName, slug: brandSlug, country: brandMeta[brandName]?.country, status: "PUBLISHED" },
          });
          brandId = b.id;
          created.brands.push(b.id);
        } else {
          brandId = `new:${brandSlug}`;
        }
        brands.set(brandSlug, brandId);
      }

      for (const [model, category, fuel, minL, maxL, opts = {}] of rows) {
        const slug = `${brandSlug}-${slugify(model)}`;
        if (existingSlugs.has(slug)) { plan.skipped.push(slug); continue; }
        const categoryId = categories.get(category);
        if (!categoryId) { missingCategories.add(category); continue; }
        existingSlugs.add(slug);
        plan.newVehicles++;
        plan.perSection[section] = (plan.perSection[section] ?? 0) + 1;
        if (!APPLY) continue;

        const electric = /electric/i.test(fuel);
        const display = priceDisplay(minL, maxL);
        const v = await prisma.vehicle.create({
          data: {
            name: model,
            slug,
            brandId,
            categoryId,
            type: section as VehicleType,
            isElectric: electric,
            isPopular: !!opts.p,
            priceMin: Math.round(minL * 100000),
            priceMax: Math.round(maxL * 100000),
            priceDisplay: display,
            bodyType: section === "CAR" ? category : undefined,
            segment: category === "Luxury Car" ? "Luxury" : undefined,
            seatingCapacity: opts.s,
            shortDescription: `${brandName} ${model} — ${fuel.toLowerCase()} ${category.toLowerCase()}, ex-showroom ${display} (approx.).`,
            status: "DRAFT",
          },
        });
        created.vehicles.push(v.id);
      }
    }
  }

  console.log(APPLY ? "APPLIED" : "DRY RUN (pass --apply to write)");
  console.log(`New brands (${plan.newBrands.length}): ${plan.newBrands.join(", ") || "none"}`);
  console.log(`New vehicles: ${plan.newVehicles}  by section: ${JSON.stringify(plan.perSection)}`);
  console.log(`Skipped (already exist): ${plan.skipped.length}${plan.skipped.length ? " — " + plan.skipped.join(", ") : ""}`);
  if (missingCategories.size) console.log(`!! Missing categories, rows skipped: ${[...missingCategories].join(", ")}`);

  if (APPLY) {
    const file = `prisma/data/import-log-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, JSON.stringify(created, null, 2));
    console.log(`Log written: ${file}  (undo with --rollback ${file})`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
