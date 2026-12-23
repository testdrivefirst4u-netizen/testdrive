// Fills in seating capacity for cars that had none, and corrects three wrong values.
// Value = the standard seat count in India; where a model offers several layouts the
// main one is stored (the 7-seater guide reads variant names for the others).
// Defender is left blank: India seat options could not be confirmed.
// Run: npx tsx --env-file .env prisma/seed-seating-capacity.ts [--apply]
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const SEATS: Record<string, number> = {
  // 4 seats
  "maruti-suzuki-jimny": 4,
  // 6 seats
  "maruti-suzuki-xl6": 6,
  // 7 seats (6/8-seat versions also exist on some)
  "hyundai-alcazar": 7, "mahindra-xuv-7xo": 7, "mg-majestor": 7, "maruti-suzuki-invicto": 7,
  "volkswagen-tayron": 7, "lexus-lm": 7, "denza-d9": 7, "mercedes-benz-eqs-suv": 7,
  // corrections: India-spec models are 5-seaters only
  "toyota-land-cruiser-300": 5, "lexus-lx": 5,
  // Eeco is now sold as a 5 or 6-seater; the 7-seater was dropped
  "maruti-suzuki-eeco": 5,
};
const FIVE = `audi-a4 audi-a6 audi-q3 audi-q5 audi-q8 audi-q8-e-tron bmw-2-series-gran-coupe bmw-3-series-lwb
bmw-5-series-lwb bmw-7-series bmw-i4 bmw-i7 bmw-ix bmw-ix1-lwb bmw-m340i bmw-x1 bmw-x3 bmw-x5 byd-atto-3 byd-seal
byd-sealion-7 citroen-basalt citroen-c3 citroen-c5-aircross citroen-ec3 creta-n-line honda-amaze honda-city
honda-city-e-hev honda-elevate hyundai-aura hyundai-creta hyundai-creta-electric hyundai-exter hyundai-grand-i10-nios
hyundai-i20 hyundai-i20-n-line hyundai-ioniq-5 hyundai-tucson hyundai-venue hyundai-venue-n-line hyundai-verna
jeep-compass jeep-grand-cherokee jeep-wrangler kia-ev6 kia-seltos kia-sonet kia-syros land-rover-range-rover
land-rover-range-rover-evoque land-rover-range-rover-sport land-rover-range-rover-velar lexus-es lexus-nx lexus-rx
mahindra-be-6 mahindra-thar-roxx mahindra-xev-9e mahindra-xuv-3xo maruti-suzuki-baleno maruti-suzuki-brezza
maruti-suzuki-celerio maruti-suzuki-dzire maruti-suzuki-e-vitara maruti-suzuki-fronx maruti-suzuki-grand-vitara
maruti-suzuki-ignis maruti-suzuki-s-presso maruti-suzuki-swift maruti-suzuki-victoris maruti-suzuki-wagon-r
mercedes-benz-c-class mercedes-benz-e-class-lwb mercedes-benz-eqa mercedes-benz-g-class mercedes-benz-gla
mercedes-benz-glc mercedes-benz-gle mercedes-benz-s-class mg-astor mg-hector mg-windsor-ev mg-zs-ev
mini-countryman-electric nissan-magnite porsche-cayenne porsche-macan porsche-macan-electric renault-kiger
renault-kwid skoda-kushaq skoda-kylaq skoda-octavia-rs skoda-slavia tata-aeris tata-altroz tata-curvv tata-curvv-ev
tata-harrier tata-harrier-ev tata-nexon tata-nexon-ev tata-punch tata-punch-ev tata-sierra tata-tiago tata-tiago-ev
tata-tigor toyota-camry toyota-glanza toyota-hilux toyota-urban-cruiser-hyryder toyota-urban-cruiser-taisor
volkswagen-golf-gti volkswagen-taigun volkswagen-tiguan-r-line volkswagen-virtus volvo-ec40 volvo-ex30 volvo-ex40
volvo-xc60`.split(/\s+/).filter(Boolean);
for (const s of FIVE) SEATS[s] = 5;

(async () => {
  let n = 0;
  for (const [slug, seats] of Object.entries(SEATS)) {
    const v = await prisma.vehicle.findUnique({ where: { slug }, select: { seatingCapacity: true } });
    if (!v) throw new Error("missing vehicle " + slug);
    if (v.seatingCapacity === seats) continue;
    if (v.seatingCapacity != null && !["toyota-land-cruiser-300", "lexus-lx", "maruti-suzuki-eeco"].includes(slug)) throw new Error(`refusing to overwrite ${slug}=${v.seatingCapacity}`);
    console.log(`${APPLY ? "set" : "would set"} ${slug}: ${v.seatingCapacity ?? "-"} -> ${seats}`);
    if (APPLY) await prisma.vehicle.update({ where: { slug }, data: { seatingCapacity: seats } });
    n++;
  }
  const left = await prisma.vehicle.findMany({ where: { type: { in: ["CAR", "EV"] }, seatingCapacity: null }, select: { slug: true } });
  console.log(`${n} changes. Still blank: ${left.map((l) => l.slug).join(", ") || "none"}${APPLY ? "" : "\nDry run. Re-run with --apply."}`);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
