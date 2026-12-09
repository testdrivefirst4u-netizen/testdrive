// Estimated on-road price in Hyderabad (Telangana) for a NEW vehicle bought by an individual.
//
// Life tax slabs: G.O.Ms.No.53 (Transport, Roads & Buildings Dept, 13 Aug 2025, effective 14 Aug 2025),
//   as reported by Deccan Chronicle, Siasat, Telangana Today, Navatelangana and insurer RTO guides.
// EV waiver: G.O.Ms.No.41 (Nov 2024) — 100% life tax + registration fee exemption until 31 Dec 2026.
// Road safety cess: Telangana Motor Vehicles Taxation (Amendment) Act 2026 — one-time cess on new registrations.
// Insurance, registration/HSRP and FASTag are typical figures, not quotes. Update this file when rules change.

export type VehicleKind = "car" | "two-wheeler";

export const CITY = { name: "Hyderabad", state: "Telangana", slug: "hyderabad" } as const;
export const RULES_UPDATED = "December 2026";

const LAKH = 100_000;

/** [upper limit (exclusive, ₹), rate]. Individual owner, first vehicle in their name. */
const CAR_SLABS: [number, number][] = [
  [5 * LAKH, 0.13],
  [10 * LAKH, 0.14],
  [20 * LAKH, 0.18],
  [50 * LAKH, 0.2],
  [Infinity, 0.21],
];
const TWO_WHEELER_SLABS: [number, number][] = [
  [50_000, 0.09],
  [1 * LAKH, 0.12],
  [2 * LAKH, 0.15],
  [Infinity, 0.18],
];

export const EV_WAIVER_UNTIL = new Date("2027-01-01T00:00:00+05:30"); // valid through 31 Dec 2026 IST
const CESS_FROM = new Date("2026-03-01T00:00:00+05:30");

export function evWaiverActive(now = new Date()) {
  return now < EV_WAIVER_UNTIL;
}

export function lifeTaxRate(kind: VehicleKind, exShowroom: number) {
  const slabs = kind === "car" ? CAR_SLABS : TWO_WHEELER_SLABS;
  return slabs.find(([max]) => exShowroom < max)![1];
}

export function slabTable(kind: VehicleKind) {
  const slabs = kind === "car" ? CAR_SLABS : TWO_WHEELER_SLABS;
  let lo = 0;
  return slabs.map(([max, rate]) => {
    const row = { from: lo, to: max === Infinity ? null : max, rate };
    lo = max;
    return row;
  });
}

/** "1.5L Petrol" / "1197 cc" / "350cc" → cc, else null */
function engineCc(engine?: string | null): number | null {
  if (!engine) return null;
  const cc = engine.match(/(\d{2,4})\s*cc/i);
  if (cc) return Number(cc[1]);
  const l = engine.match(/(\d(?:\.\d)?)\s*l\b/i);
  if (l) return Math.round(Number(l[1]) * 1000);
  return null;
}

/** Third-party premiums are IRDAI-fixed (long-term policy mandatory for new vehicles); own-damage is an estimate. */
function insurance(kind: VehicleKind, ex: number, electric: boolean, engine?: string | null) {
  const idv = ex * 0.95;
  const cc = engineCc(engine);
  if (kind === "car") {
    const tp = electric ? 9_044 : cc && cc > 1500 ? 24_596 : cc && cc <= 1000 ? 6_521 : 10_640; // 3-year TP
    return Math.round(idv * 0.02 + tp);
  }
  const tp = electric ? 2_466 : cc ? (cc <= 150 ? 3_851 : cc <= 350 ? 7_365 : 15_117) : ex <= 1.5 * LAKH ? 3_851 : ex <= 3 * LAKH ? 7_365 : 15_117; // 5-year TP
  return Math.round(idv * 0.015 + tp);
}

export type OnRoad = {
  exShowroom: number;
  lifeTaxRate: number;
  lifeTax: number;
  evWaiver: boolean;
  registration: number;
  cess: number;
  insurance: number;
  tcs: number;
  fastag: number;
  total: number;
};

export function onRoadHyderabad(
  exShowroom: number,
  kind: VehicleKind,
  opts: { electric?: boolean; engine?: string | null; now?: Date } = {},
): OnRoad {
  const now = opts.now ?? new Date();
  const electric = !!opts.electric;
  const evWaiver = electric && evWaiverActive(now);
  const rate = evWaiver ? 0 : lifeTaxRate(kind, exShowroom);
  const lifeTax = Math.round(exShowroom * rate);
  // registration fee + smart-card RC + HSRP plates + hypothecation/handling (fee part waived for EVs)
  const registration = kind === "car" ? (evWaiver ? 1_500 : 3_500) : evWaiver ? 700 : 1_500;
  const cess = now >= CESS_FROM ? (kind === "car" ? 5_000 : 2_000) : 0;
  const ins = insurance(kind, exShowroom, electric, opts.engine);
  const tcs = exShowroom > 10 * LAKH ? Math.round(exShowroom * 0.01) : 0; // refundable / adjustable against income tax
  const fastag = kind === "car" ? 500 : 0;
  return {
    exShowroom,
    lifeTaxRate: rate,
    lifeTax,
    evWaiver,
    registration,
    cess,
    insurance: ins,
    tcs,
    fastag,
    total: exShowroom + lifeTax + registration + cess + ins + tcs + fastag,
  };
}

export function kindForType(type: string): VehicleKind {
  return type === "BIKE" || type === "SCOOTER" ? "two-wheeler" : "car";
}
