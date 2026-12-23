// Fills claimed range on EV variants that had none. Only figures confirmed by two sources (checked 23 Dec 2026):
// Tiago EV (Autocar India, DriveSpark), Comet EV (MG India, Autocar India), Punch EV 40 (Autocar India, CarDekho),
// Nexon EV (Tata Motors, Autocar India), Harrier EV (Autocar India, CarDekho), XEV 9e (Autocar India, DriveSpark, EVO India),
// ZS EV (MG India, ZigWheels), M9 (Autocar India, CarWale). Curvv EV, Punch EV 30, Porsche and EQS left blank (sources disagree).
// Run: npx tsx --env-file .env prisma/seed-ev-range.ts [--apply]
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

const RULES: Record<string, (name: string) => string | null> = {
  "tata-tiago-ev": (n) => (/\b19\b/.test(n) ? "226 km (MIDC)" : /\b24\b|\bLR\b/.test(n) ? "285 km (MIDC)" : null),
  "mg-comet-ev": () => "230 km (ARAI)",
  "tata-punch-ev": (n) => (/\b40\b/.test(n) ? "468 km (MIDC P1 + P2)" : null),
  "tata-nexon-ev": (n) => (/\bMR\b/.test(n) ? "275 km (MIDC)" : /\b45\b/.test(n) ? "489 km (MIDC)" : null),
  "tata-harrier-ev": (n) => (/AWD/i.test(n) ? "622 km (MIDC P1 + P2)" : /75/.test(n) ? "627 km (MIDC P1 + P2)" : /\b65\b/.test(n) ? "538 km (MIDC P1 + P2)" : null),
  "mahindra-xev-9e": (n) => (/70\s*kWh/i.test(n) ? "626 km (MIDC P1 + P2)" : /79\s*kWh/i.test(n) ? "676 km (MIDC P1 + P2)" : null),
  "mg-zs-ev": () => "461 km (ARAI)",
  "mg-m9": () => "548 km (MIDC)",
};

(async () => {
  let n = 0;
  for (const [slug, rule] of Object.entries(RULES)) {
    const v = await prisma.vehicle.findUnique({ where: { slug }, select: { variants: { select: { id: true, name: true, range: true } } } });
    if (!v) throw new Error("missing " + slug);
    for (const x of v.variants) {
      const r = rule(x.name);
      if (!r) { console.log(`  no rule: ${slug} / ${x.name}`); continue; }
      if (x.range) continue;
      console.log(`${APPLY ? "set" : "would set"} ${slug} / ${x.name} -> ${r}`);
      if (APPLY) await prisma.variant.update({ where: { id: x.id }, data: { range: r } });
      n++;
    }
  }
  console.log(`${n} variants${APPLY ? " updated" : ". Dry run. Re-run with --apply."}`);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
