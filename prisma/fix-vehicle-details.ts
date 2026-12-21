// One-off content update (Dec 2026): replaces wrong AI-written engine, power, mileage, highlights,
// pros/cons and feature lists on 20 Hyundai/Maruti pages. Facts come from our variant and spec tables
// (maker data). Hyundai mileage is the claimed ARAI figure reported by Autocar India, CarWale and
// CarDekho; models where sources disagree have mileage null (hidden on the page).
// Saves the old values first. Dry run by default.
// Usage: npx tsx --env-file .env prisma/fix-vehicle-details.ts <backup-file.json> [--apply]
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const BACKUP = process.argv[2];
if (!BACKUP || BACKUP.startsWith("--")) throw new Error("Give a backup file path as the first argument");

type Fix = { engine?: string; power: string; torque: string | null; mileage?: string | null; ev?: { battery: string; range: string; charging: string | null }; hi: string[]; pros: string[]; cons: string[] };

const K12 = { engine: "1.2L petrol / CNG", power: "83 PS (petrol) / 69 PS (CNG)", torque: "113.8 Nm (petrol) / 95.2 Nm (CNG)" };
const TURBO10 = { engine: "1.0L turbo petrol", power: "120 PS", torque: "172 Nm" };
const TURBO15 = { engine: "1.5L turbo petrol", power: "160 PS", torque: "253 Nm" };

const FIX: Record<string, Fix> = {
  "creta-n-line": {
    ...TURBO15, mileage: "18.4 kmpl (DCT)",
    hi: ["1.5L turbo petrol engine with 160 PS and 253 Nm", "6-speed manual or 7-speed DCT automatic", "Panoramic sunroof", "10.25-inch touchscreen and 10.25-inch digital cluster", "Bose 8-speaker sound system", "18-inch wheels"],
    pros: ["Same 160 PS turbo engine with a manual or an automatic", "Ventilated front seats and an electric driver's seat", "Surround view camera", "ADAS available"],
    cons: ["Only one engine choice, with no diesel", "Sold only in the N10 trim, so there is no lower-priced version", "Starts well above the regular Creta"],
  },
  "hyundai-alcazar": {
    engine: "1.5L turbo petrol / 1.5L diesel", power: "160 PS (petrol) / 116 PS (diesel)", torque: "253 Nm (petrol) / 250 Nm (diesel)", mileage: "17.5-18 kmpl (petrol) / 18.1-20.4 kmpl (diesel)",
    hi: ["Three-row SUV", "1.5L turbo petrol or 1.5L diesel engine", "Manual and automatic with both engines", "Bose 8-speaker sound system", "10.25-inch navigation screen and 10.25-inch digital cluster", "Surround view camera"],
    pros: ["Third row for bigger families", "Automatic available with petrol and diesel", "Claimed 20.4 kmpl with the diesel manual", "Ventilated front seats and dual-zone climate control"],
    cons: ["No CNG or hybrid option", "ADAS only on select variants", "Costs more than the five-seat Creta"],
  },
  "hyundai-aura": {
    ...K12, mileage: null,
    hi: ["Compact sedan under 4 metres long", "1.2L petrol or factory-fitted CNG", "5-speed manual or AMT automatic", "Six airbags as standard", "ABS with EBD"],
    pros: ["Factory-fitted CNG option", "Six airbags on every variant", "Short length suits city parking"],
    cons: ["No diesel or turbo petrol engine", "Automatic only on the SX+ petrol", "CNG comes only with a manual gearbox"],
  },
  "hyundai-creta": {
    engine: "1.5L petrol / 1.5L turbo petrol / 1.5L diesel", power: "115 PS / 160 PS / 116 PS", torque: "143.8 Nm / 253 Nm / 250 Nm", mileage: "17.4-18.4 kmpl (petrol) / 19.1-21.8 kmpl (diesel)",
    hi: ["Three engines: 1.5L petrol, 1.5L turbo petrol and 1.5L diesel", "Manual, IVT, 6-speed automatic and 7-speed DCT gearboxes", "Panoramic sunroof", "10.25-inch touchscreen and 10.25-inch digital cluster", "Bose 8-speaker sound system", "Surround view camera"],
    pros: ["Wide choice of engines and gearboxes", "Diesel is still offered, with a manual or an automatic", "Claimed 21.8 kmpl with the diesel manual", "Ventilated front seats available"],
    cons: ["No CNG or hybrid option", "ADAS only on select variants", "160 PS turbo engine comes only in the King trim with the DCT"],
  },
  "hyundai-creta-electric": {
    power: "135 PS (42 kWh) / 171 PS (51.4 kWh)", torque: null, ev: { battery: "42 kWh / 51.4 kWh", range: "420 km (42 kWh) / 510 km (51.4 kWh)", charging: "6 hrs (42 kWh) / 7 hrs 15 min (51.4 kWh) with 7.4 kW AC charger" },
    hi: ["Two batteries: 42 kWh and 51.4 kWh", "Claimed range of up to 510 km", "10-80% DC fast charge in a claimed 39 minutes", "Panoramic sunroof", "10.25-inch touchscreen and 10.25-inch digital cluster", "Bose 8-speaker sound system"],
    pros: ["Choice of two battery sizes", "Up to 171 PS with the bigger battery", "Ventilated front seats", "Smart cruise control with stop and go available"],
    cons: ["Real-world range is lower than the claimed figure", "A home charge takes 6 to 7 hours or more, even with a 7.4 kW charger", "Costs more than the petrol Creta"],
  },
  "hyundai-exter": {
    ...K12, mileage: "19.4 kmpl (manual) / 19.2 kmpl (AMT) / 27.1 km/kg (CNG)",
    hi: ["1.2L petrol or factory-fitted CNG", "5-speed manual or AMT automatic", "Six airbags as standard", "Electric sunroof", "8-inch touchscreen with navigation", "Hyundai Bluelink connected features"],
    pros: ["Factory-fitted CNG option", "Six airbags on every variant", "Electric sunroof available", "Wide choice of automatic variants"],
    cons: ["No diesel or turbo petrol engine", "CNG comes only with a manual gearbox", "Sunroof, bigger screen and similar features depend on the variant"],
  },
  "hyundai-grand-i10-nios": {
    ...K12, mileage: null,
    hi: ["1.2L petrol or factory-fitted CNG", "5-speed manual or AMT automatic", "Six airbags as standard", "8-inch touchscreen with Android Auto and Apple CarPlay", "Rear camera"],
    pros: ["Factory-fitted CNG option", "Six airbags on every variant", "Compact 3.8-metre length for city use", "AMT automatic for easier traffic driving"],
    cons: ["Only one engine, with no turbo or diesel", "CNG comes only with a manual gearbox", "Touchscreen and push-button start depend on the variant"],
  },
  "hyundai-i20": {
    engine: "1.2L petrol", power: "83 PS (manual) / 88 PS (IVT)", torque: "114.7 Nm", mileage: null,
    hi: ["1.2L petrol engine", "5-speed manual or IVT automatic", "Electric sunroof", "8-inch touchscreen with wireless Apple CarPlay and Android Auto", "Bose 7-speaker sound system", "Side and curtain airbags"],
    pros: ["Smooth IVT automatic option", "Sunroof and Bose sound available", "Wide 1,775 mm body and a 2,580 mm wheelbase"],
    cons: ["No diesel or CNG option", "Turbo petrol is sold only in the i20 N Line", "Sunroof and Bose sound depend on the variant"],
  },
  "hyundai-i20-n-line": {
    ...TURBO10, mileage: null,
    hi: ["1.0L turbo petrol engine with 120 PS and 172 Nm", "6-speed manual or 7-speed DCT automatic", "Electric sunroof", "8-inch touchscreen", "16-inch wheels"],
    pros: ["More power than the regular i20", "Manual and automatic both offered", "Cruise control and push-button start available"],
    cons: ["DCT automatic only on the N8", "No diesel or CNG option", "Starts well above the regular i20"],
  },
  "hyundai-ioniq-5": {
    power: "228.5 PS", torque: null, ev: { battery: "84 kWh", range: "690 km", charging: "7 hrs 35 min (10-100%, 11 kW AC charger)" },
    hi: ["84 kWh battery", "Claimed range of up to 690 km", "10-80% in a claimed 18 minutes on a 350 kW charger", "168 kW (228.5 PS) motor with rear-wheel drive", "20-inch wheels", "3,000 mm wheelbase"],
    pros: ["Longest claimed range of the Hyundai EVs we list", "Very fast DC charging support", "Long 3-metre wheelbase"],
    cons: ["Only one variant in India", "No all-wheel drive option", "The 18-minute charge needs a 350 kW charger, which is still uncommon"],
  },
  "hyundai-venue": {
    engine: "1.2L petrol / 1.0L turbo petrol / 1.5L diesel", power: "83 PS / 120 PS / 116 PS", torque: "114.7 Nm / 172 Nm / 250 Nm", mileage: "18.05-20 kmpl (petrol) / 17.9-20.99 kmpl (diesel)",
    hi: ["Three engines: 1.2L petrol, 1.0L turbo petrol and 1.5L diesel", "Manual, 7-speed DCT and 6-speed automatic gearboxes", "12.3-inch touchscreen and 12.3-inch digital cluster", "Bose 8-speaker sound system", "Surround view camera", "Electric sunroof"],
    pros: ["Wide choice of engines", "Diesel is offered with a manual or an automatic", "Big 12.3-inch screens on higher variants", "Ventilated front seats available"],
    cons: ["The 1.2L petrol has no automatic option", "No CNG option", "ADAS only on select variants"],
  },
  "hyundai-venue-n-line": {
    ...TURBO10, mileage: "18.74 kmpl (manual) / 20 kmpl (DCT)",
    hi: ["1.0L turbo petrol engine with 120 PS and 172 Nm", "6-speed manual or 7-speed DCT automatic", "12.3-inch touchscreen and 12.3-inch digital cluster", "Bose 8-speaker sound system", "Traction control modes for sand, mud and snow", "Electric sunroof"],
    pros: ["Manual and automatic both offered", "Claimed 20 kmpl with the DCT", "Surround view camera and ventilated front seats available"],
    cons: ["Only one engine choice, with no diesel", "The N10 trim comes only with the DCT", "ADAS only on select variants"],
  },
  "hyundai-verna": {
    engine: "1.5L petrol / 1.5L turbo petrol", power: "115 PS / 160 PS", torque: "143.8 Nm / 253 Nm", mileage: "18.6-19.6 kmpl (petrol) / 20-20.6 kmpl (turbo)",
    hi: ["1.5L petrol or 160 PS 1.5L turbo petrol", "Manual, IVT and 7-speed DCT gearboxes", "10.25-inch touchscreen and 10.25-inch digital cluster", "Surround view camera", "Ventilated front seats", "Electric sunroof"],
    pros: ["Powerful 160 PS turbo engine", "Manual and automatic with both engines", "Claimed 20.6 kmpl with the turbo DCT", "Long 2,670 mm wheelbase"],
    cons: ["No diesel, CNG or hybrid option", "Turbo engine starts from the HX 8 trim", "Sits lower than an SUV on broken roads"],
  },
  "maruti-suzuki-baleno": {
    engine: "1.2L petrol / CNG", power: "83 PS (petrol) / 70 PS (CNG)", torque: "112.4 Nm (petrol) / 101.8 Nm (CNG)", mileage: "23.80-24.77 kmpl (petrol) / 33.61-34.47 km/kg (CNG)",
    hi: ["1.2L petrol or factory-fitted CNG", "5-speed manual or AGS automatic", "CNG available with an automatic", "Front, side and curtain airbags", "9-inch touchscreen with wireless smartphone connection", "318-litre boot"],
    pros: ["Claimed mileage of up to 24.77 kmpl on petrol", "CNG is offered with a manual or an automatic", "318-litre boot", "Light kerb weight of under one tonne"],
    cons: ["No diesel or turbo petrol engine", "No ADAS", "CNG only in the Delta and Zeta trims"],
  },
  "maruti-suzuki-e-vitara": {
    power: "144 PS (49 kWh) / 174 PS (61 kWh)", torque: null, ev: { battery: "49 kWh / 61 kWh", range: "440 km (49 kWh) / 543 km (61 kWh)", charging: null },
    hi: ["Two batteries: 49 kWh and 61 kWh", "Claimed range of up to 543 km", "10.1-inch touchscreen and 10.25-inch driver display", "ADAS available", "Ventilated seats available", "Suzuki Connect connected features"],
    pros: ["Choice of two battery sizes", "Claimed 543 km with the bigger battery", "Long 2,700 mm wheelbase"],
    cons: ["Real-world range is lower than the claimed figure", "The smaller battery comes only in the base Delta", "No all-wheel drive option in our list"],
  },
  "maruti-suzuki-fronx": {
    engine: "1.2L petrol / 1.0L turbo petrol / 1.2L CNG", power: "90 PS / 100 PS / 77.5 PS", torque: "113 Nm / 147.6 Nm / 98.5 Nm", mileage: "20.01-22.89 kmpl (petrol) / 28.51 km/kg (CNG)",
    hi: ["1.2L petrol, 1.0L turbo petrol or factory-fitted CNG", "5-speed manual, AGS and 6-speed automatic gearboxes", "Front, side and curtain airbags", "9-inch touchscreen", "308-litre boot"],
    pros: ["Claimed 22.89 kmpl with the 1.2L AGS", "CNG and turbo petrol both offered", "Two kinds of automatic to choose from"],
    cons: ["No diesel engine option", "CNG comes only with a manual, in the Sigma and Delta trims", "6-speed automatic only on the Zeta and Alpha"],
  },
  "maruti-suzuki-grand-vitara": {
    engine: "1.5L petrol / 1.5L strong hybrid / 1.5L CNG", power: "103 PS (petrol) / 92 PS (hybrid engine)", torque: "139 Nm (petrol) / 122 Nm (hybrid engine)", mileage: "19.20-21.11 kmpl (petrol) / 27.97 kmpl (hybrid) / 26.6 km/kg (CNG)",
    hi: ["Petrol, strong hybrid and factory-fitted CNG options", "Claimed 27.97 kmpl with the strong hybrid", "ALLGRIP all-wheel drive available", "Front, side and curtain airbags", "Ventilated seats available", "17-inch wheels"],
    pros: ["Very high claimed mileage with the strong hybrid", "One of the few SUVs in this class with all-wheel drive", "CNG option for low running costs"],
    cons: ["No diesel or turbo petrol engine", "All-wheel drive only on the Alpha automatic", "CNG comes only with a manual gearbox"],
  },
  "maruti-suzuki-invicto": {
    engine: "2.0L petrol strong hybrid", power: "152 PS (engine)", torque: "188 Nm (engine)", mileage: "22.16 kmpl",
    hi: ["2.0L strong hybrid petrol engine", "Claimed 22.16 kmpl", "e-CVT automatic on every variant", "7 or 8 seats", "10.1-inch touchscreen", "Ventilated seats available"],
    pros: ["High claimed mileage for a large MPV", "Choice of 7 or 8 seats", "Automatic gearbox as standard", "Long 2,850 mm wheelbase"],
    cons: ["No manual, diesel or CNG option", "Every variant costs more than ₹25 lakh (ex-showroom)", "4,755 mm length needs more parking space"],
  },
  "maruti-suzuki-jimny": {
    engine: "1.5L petrol", power: "105 PS", torque: "134.2 Nm", mileage: "16.94 kmpl (manual) / 16.39 kmpl (automatic)",
    hi: ["ALLGRIP PRO 4x4 with low-range gear", "1.5L petrol engine", "5-speed manual or 4-speed automatic", "Front, side and curtain airbags", "9-inch touchscreen", "3,985 mm long"],
    pros: ["Real 4x4 hardware on every variant", "Manual and automatic both offered", "Compact size for narrow trails and city parking"],
    cons: ["Seats only four people", "No diesel or turbo petrol engine", "Lower claimed mileage than most compact SUVs"],
  },
  "maruti-suzuki-xl6": {
    engine: "1.5L petrol / CNG", power: "103 PS (petrol) / 88 PS (CNG)", torque: "139 Nm (petrol) / 121.5 Nm (CNG)", mileage: "20.27-20.97 kmpl (petrol) / 26.32 km/kg (CNG)",
    hi: ["Six-seater MPV", "1.5L petrol or factory-fitted CNG", "5-speed manual or 6-speed automatic", "Six airbags as standard", "Ventilated seats available", "7-inch touchscreen"],
    pros: ["Six seats in three rows", "Claimed 20.97 kmpl with the petrol manual", "Six airbags on every variant", "CNG option"],
    cons: ["No diesel engine option", "CNG only in the Zeta manual", "Seats six, not seven"],
  },
};

// Corrections to the spec table: [vehicle, item, new value, or null to remove the row]
const SPEC_FIX: [string, string, string | null][] = [
  ["hyundai-alcazar", "Engine Displacement", "1482 cc (petrol) / 1493 cc (diesel)"],
  ["hyundai-alcazar", "Touchscreen Size", '26.03 cm (10.25")'],
  ["hyundai-aura", "Airbags", "6 (standard)"],
  ["hyundai-exter", "Airbags", "6 (standard)"],
  ["hyundai-grand-i10-nios", "Airbags", "6 (standard)"],
  ["maruti-suzuki-xl6", "Airbags", "6 (standard)"],
  ["hyundai-i20-n-line", "Apple CarPlay / Android Auto", null],
  ["maruti-suzuki-e-vitara", "Claimed Range", "440 km (49 kWh) / 543 km (61 kWh)"],
];

// Feature list rebuilt from the spec table, so it can't contradict it
const FEATURES: [item: string, category: string, name: (v: string) => string][] = [
  ["Airbags", "Safety", (v) => (/^6/.test(v) ? "Six airbags" : /curtain/i.test(v) ? "Front, side and curtain airbags" : "Airbags")],
  ["ABS", "Safety", () => "ABS with EBD"],
  ["Electronic Stability Control", "Safety", () => "Electronic stability control"],
  ["ISOFIX", "Safety", () => "ISOFIX child seat mounts"],
  ["Rear Camera", "Safety", (v) => (/surround/i.test(v) ? "Surround view camera" : "Rear camera")],
  ["ADAS", "Safety", () => "ADAS driver assistance"],
  ["Sunroof", "Comfort & Convenience", (v) => (/panoramic/i.test(v) ? "Panoramic sunroof" : "Electric sunroof")],
  ["Climate Control", "Comfort & Convenience", (v) => (/dual/i.test(v) ? "Dual-zone climate control" : "Automatic climate control")],
  ["Ventilated Seats", "Comfort & Convenience", () => "Ventilated front seats"],
  ["Cruise Control", "Comfort & Convenience", (v) => (/stop/i.test(v) ? "Smart cruise control with stop and go" : "Cruise control")],
  ["Power Seats", "Comfort & Convenience", () => "Electric driver's seat"],
  ["Keyless Entry", "Comfort & Convenience", () => "Keyless entry"],
  ["Push Button Start", "Comfort & Convenience", () => "Push-button start"],
  ["Touchscreen Size", "Infotainment", () => "Touchscreen infotainment system"],
  ["Apple CarPlay / Android Auto", "Infotainment", (v) => (/wireless/i.test(v) ? "Wireless Apple CarPlay and Android Auto" : "Apple CarPlay and Android Auto")],
  ["Speakers", "Infotainment", (v) => (/bose/i.test(v) ? "Bose sound system" : "")],
  ["Connected Car Tech", "Infotainment", (v) => v + " connected features"],
];

async function main() {
  const vs = await prisma.vehicle.findMany({
    where: { slug: { in: Object.keys(FIX) } },
    include: { features: true, specGroups: { include: { specValues: { include: { specItem: true } } } }, variants: { where: { mileage: "19.38 kmpl" } } },
  });
  if (vs.length !== Object.keys(FIX).length) throw new Error(`found ${vs.length} vehicles`);
  if (APPLY) {
    if (fs.existsSync(BACKUP)) throw new Error("backup file already exists");
    fs.writeFileSync(BACKUP, JSON.stringify(vs, null, 1));
  }
  for (const v of vs) {
    const f = FIX[v.slug];
    const values = v.specGroups.flatMap((g) => g.specValues);
    for (const [slug, item, value] of SPEC_FIX.filter((x) => x[0] === v.slug)) {
      const hits = values.filter((s) => s.specItem.name === item);
      if (hits.length !== 1) throw new Error(`${slug}: ${hits.length} rows for ${item}`);
      if (APPLY) await (value ? prisma.vehicleSpecValue.update({ where: { id: hits[0].id }, data: { value } }) : prisma.vehicleSpecValue.delete({ where: { id: hits[0].id } }));
      hits[0].value = value ?? "";
    }
    const get = (n: string) => values.find((s) => s.specItem.name === n)?.value ?? "";
    const features = FEATURES.flatMap(([item, category, name]) => {
      const val = get(item);
      const n = val && !/^no$/i.test(val) ? name(val) : "";
      return n ? [{ vehicleId: v.id, category, name: n }] : [];
    }).map((x, sortOrder) => ({ ...x, sortOrder }));
    console.log(`\n${v.slug}: ${v.features.length} -> ${features.length} features: ${features.map((x) => x.name).join("; ")}`);
    if (!APPLY) continue;
    await prisma.vehicle.update({
      where: { id: v.id },
      data: {
        engine: f.engine ?? null, power: f.power, torque: f.torque, mileage: f.mileage ?? null, topSpeed: null,
        keyHighlights: f.hi, pros: f.pros, cons: f.cons,
        ...(f.ev ? { batteryCapacity: f.ev.battery, range: f.ev.range, chargingTime: f.ev.charging, motorPower: f.power, motorTorque: null, fastCharging: true } : {}),
        ...(v.slug === "hyundai-exter" ? { segment: "Compact SUV" } : {}),
        ...(v.slug === "maruti-suzuki-e-vitara" ? { shortDescription: "Maruti Suzuki e Vitara electric SUV" } : {}),
      },
    });
    // The strong hybrid Alpha+ had the petrol figure; its sister variants use the same powertrain
    if (v.slug === "maruti-suzuki-grand-vitara" && v.variants.length === 1) await prisma.variant.update({ where: { id: v.variants[0].id }, data: { mileage: "27.97 (km/l)*" } });
    if (features.length) {
      await prisma.vehicleFeature.deleteMany({ where: { vehicleId: v.id } });
      await prisma.vehicleFeature.createMany({ data: features });
    }
  }
}
main().then(() => 0, (e) => { console.error(e); return 1; }).then(async (c) => { await prisma.$disconnect(); process.exit(c); });
