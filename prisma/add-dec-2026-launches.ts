// Adds the December 2026 launches (Honda Alpha EV, JSW Combat PHEV) as DRAFT listings; the OEM import
// (prisma/data/oem/dec-2026-launches.json) then fills images, colours, variants, specs and prices.
// Usage: npx tsx --env-file .env prisma/add-dec-2026-launches.ts [--apply] [--publish]
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const PUBLISH = process.argv.includes("--publish");
const SLUGS = ["honda-alpha", "jsw-combat", "mercedes-benz-glc-electric", "mini-cooper-electric", "denza-d9", "denza-z9-gt"];

(async () => {
  if (PUBLISH) {
    const r = await prisma.vehicle.updateMany({ where: { slug: { in: SLUGS }, status: "DRAFT", featuredImage: { not: null }, priceMin: { gt: 0 } }, data: { status: "PUBLISHED" } });
    console.log(`published ${r.count}`);
    return;
  }

  let jsw = await prisma.brand.findFirst({ where: { slug: "jsw" } });
  if (!jsw) {
    console.log(APPLY ? "create brand JSW" : "would create brand JSW");
    if (APPLY) jsw = await prisma.brand.create({ data: { name: "JSW", slug: "jsw", country: "India", description: "JSW Motors, the passenger-vehicle arm of India's JSW Group, builds cars at Chhatrapati Sambhajinagar, Maharashtra. Its first model is the Combat plug-in hybrid SUV.", status: "PUBLISHED" } });
  }
  let denza = await prisma.brand.findFirst({ where: { slug: "denza" } });
  if (!denza) {
    console.log(APPLY ? "create brand Denza" : "would create brand Denza");
    if (APPLY) denza = await prisma.brand.create({ data: { name: "Denza", slug: "denza", country: "China", description: "Denza is the luxury electric-vehicle brand of BYD, sold in India through BYD's dealer network.", status: "PUBLISHED" } });
  }
  const mercedes = await prisma.brand.findFirstOrThrow({ where: { slug: "mercedes-benz" } });
  const mini = await prisma.brand.findFirstOrThrow({ where: { slug: "mini" } });
  const honda = await prisma.brand.findFirstOrThrow({ where: { slug: "honda" } });
  const evTpl = await prisma.vehicle.findFirstOrThrow({ where: { slug: "hyundai-creta-electric" }, select: { categoryId: true } });
  const suvTpl = await prisma.vehicle.findFirstOrThrow({ where: { slug: "mahindra-xuv-7xo" }, select: { categoryId: true } });

  const NEW = [
    {
      slug: "honda-alpha", name: "Alpha", brandId: honda.id, categoryId: evTpl.categoryId, type: "EV" as const, isElectric: true,
      bodyType: "SUV", segment: "Midsize SUV", launchDate: new Date("2026-12-02"), seatingCapacity: 5,
      batteryCapacity: "51.3 kWh", range: "502 km (ARAI)", motorPower: "165 hp", motorTorque: "196 Nm", dcChargingTime: "15–80% in about 32 min (90 kW)",
      shortDescription: "Honda's first electric SUV for India: 51.3 kWh LFP battery, 502 km ARAI range, ADAS on every variant.",
    },
    {
      slug: "jsw-combat", name: "Combat", brandId: jsw?.id, categoryId: suvTpl.categoryId, type: "CAR" as const, isElectric: false,
      bodyType: "SUV", segment: "Midsize SUV", launchDate: new Date("2026-12-03"), seatingCapacity: 5,
      engine: "1.5L Turbo Petrol PHEV", power: "359 hp (combined)", torque: "590 Nm (combined)", batteryCapacity: "18.4 kWh", range: "89 km electric (ARAI)",
      shortDescription: "JSW Motors' first car: a plug-in hybrid SUV with 359 hp, 89 km electric range and over 1,100 km total range.",
    },
    { slug: "mercedes-benz-glc-electric", name: "GLC Electric", brandId: mercedes.id, categoryId: evTpl.categoryId, type: "EV" as const, isElectric: true, bodyType: "SUV", segment: "Luxury SUV", launchDate: new Date("2026-11-04"), seatingCapacity: 5 },
    { slug: "mini-cooper-electric", name: "Cooper Electric", brandId: mini.id, categoryId: evTpl.categoryId, type: "EV" as const, isElectric: true, bodyType: "Hatchback", segment: "Luxury Hatchback", launchDate: new Date("2026-11-27"), seatingCapacity: 4 },
    { slug: "denza-d9", name: "D9", brandId: denza?.id, categoryId: evTpl.categoryId, type: "EV" as const, isElectric: true, bodyType: "MPV", segment: "Luxury MPV", launchDate: new Date("2026-11-13") },
    { slug: "denza-z9-gt", name: "Z9 GT", brandId: denza?.id, categoryId: evTpl.categoryId, type: "EV" as const, isElectric: true, bodyType: "Shooting Brake", segment: "Luxury Grand Tourer", launchDate: new Date("2026-11-13"), seatingCapacity: 5 },
  ];

  for (const n of NEW) {
    if (await prisma.vehicle.findUnique({ where: { slug: n.slug }, select: { id: true } })) { console.log(`skip ${n.slug}: exists`); continue; }
    if (!n.brandId) { console.log(`would create ${n.slug} (brand created on --apply)`); continue; }
    console.log(APPLY ? "create" : "would create", n.slug);
    if (APPLY) await prisma.vehicle.create({ data: { ...n, brandId: n.brandId, isNew: true, availabilityStatus: "available", status: "DRAFT" } });
  }
})().finally(() => prisma.$disconnect());
