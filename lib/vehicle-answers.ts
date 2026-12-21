import prisma from "@/lib/prisma";
import { formatPrice } from "@/lib/price";
import { kindForType, onRoadHyderabad, evWaiverActive } from "@/lib/onroad-telangana";
import type { Faq } from "@/lib/article-answers";

// Short answers for vehicle pages. Built only from checked fields (prices, variants, Telangana tax rules),
// never from the free-text mileage/engine fields, so an answer can't contradict the price on the page.

type V = {
  id: string; name: string; type: string; isElectric: boolean; engine: string | null; bodyType: string | null;
  brandId: string; priceMin: number | null; priceMax: number | null; availabilityStatus: string;
  brand: { name: string };
  variants: { name: string; priceMin: number | null; fuelType: string | null; transmission: string | null; engine: string | null }[];
};

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const list = (a: string[], word = "and") => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} ${word} ${a[a.length - 1]}`);
export const monthYear = () => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());

export const fullVehicleName = (v: { name: string; brand: { name: string } }) =>
  v.name.toLowerCase().startsWith(v.brand.name.toLowerCase()) ? v.name : `${v.brand.name} ${v.name}`;

const isAuto = (t?: string | null) => /auto|\bat\b|amt|dct|dsg|cvt|ivt|dual.?clutch|ags|dca|tronic|pdk|torque converter/i.test(t ?? "");
const isManual = (t?: string | null) => /manual|\bmt\b|imt/i.test(t ?? "");
const isCng = (f?: string | null) => /cng/i.test(f ?? "");
const isDiesel = (f?: string | null) => /diesel/i.test(f ?? "");

function facts(v: V) {
  const full = fullVehicleName(v);
  const ev = v.type === "EV" || v.isElectric;
  const priced = v.variants.filter((x) => (x.priceMin ?? 0) > 0).sort((a, b) => a.priceMin! - b.priceMin!);
  const discontinued = v.availabilityStatus === "discontinued";
  const range = !v.priceMin ? "" : v.priceMax && v.priceMax > v.priceMin ? `${formatPrice(v.priceMin)} to ${formatPrice(v.priceMax)}` : formatPrice(v.priceMin);
  // Same inputs as the on-road price page, so both pages show the same figure
  const kind = kindForType(v.type);
  const road = (ex: number, fuel?: string | null, engine?: string | null) =>
    onRoadHyderabad(ex, kind, { electric: ev || /electric/i.test(fuel ?? ""), engine: engine ?? v.engine });
  const local = v.type !== "COMMERCIAL" && !discontinued && !!v.priceMin;
  const rows = priced.length
    ? priced.map((x) => road(x.priceMin!, x.fuelType, x.engine))
    : v.priceMin ? [road(v.priceMin), ...(v.priceMax && v.priceMax > v.priceMin ? [road(v.priceMax)] : [])] : [];
  const top = rows.reduce((a, b) => (b.total > a.total ? b : a), rows[0]);
  return { full, ev, priced, discontinued, range, kind, local, base: rows[0], top };
}

/** Title and description for search results. */
export function vehicleSeoText(v: V) {
  const f = facts(v);
  if (f.discontinued) {
    return {
      title: `${f.full} Price, Variants & Specs (Discontinued)`,
      description: `The ${f.full} is no longer sold new in India. See its last listed price${f.range ? ` (${f.range}, ex-showroom)` : ""}, variants, specifications and photos.`,
    };
  }
  const n = f.priced.length;
  return {
    title: v.type === "COMMERCIAL" ? `${f.full} Price, Variants & Specs` : `${f.full} Price, Variants & Specs (${monthYear()})`,
    description: `${f.full}${f.range ? ` price: ${f.range} (ex-showroom).` : ":"}${f.local && f.base ? ` On-road in Hyderabad from about ${formatPrice(f.base.total)}.` : ""} Compare ${n > 1 ? `${n} variants, ` : ""}specs, colours and photos.`,
  };
}

export async function vehicleAnswers(v: V): Promise<{ summary: string; faqs: Faq[] }> {
  const { full, ev, priced, discontinued, range, kind, local, base, top } = facts(v);
  const faqs: Faq[] = [];
  const cheapest = priced[0];
  const dearest = priced[priced.length - 1];

  const fuels = ev ? [] : [
    priced.some((x) => /petrol|petol/i.test(x.fuelType ?? "")) && "petrol",
    priced.some((x) => isDiesel(x.fuelType)) && "diesel",
    priced.some((x) => isCng(x.fuelType)) && "CNG",
    priced.some((x) => /hybrid/i.test(x.fuelType ?? "") && !/mild/i.test(x.fuelType ?? "")) && "hybrid",
  ].filter((x): x is string => !!x);
  const manual = priced.filter((x) => isManual(x.transmission));
  const auto = priced.filter((x) => isAuto(x.transmission));
  // Only describe gearboxes when every variant's gearbox is known
  const known = priced.every((x) => isAuto(x.transmission) || isManual(x.transmission));
  const cheapestAuto = auto.find((x) => !isManual(x.transmission));
  const gears = !known ? [] : [manual.length && "manual", auto.length && "automatic"].filter((x): x is string => !!x);

  // ── Summary ──
  const s: string[] = [];
  if (discontinued) s.push(`The ${full} is no longer sold new in India.${range ? ` Its last listed price was ${range} (ex-showroom).` : ""}`);
  else if (range) s.push(v.type === "COMMERCIAL"
    ? `The ${full} costs approximately ${range} (ex-showroom). Prices vary by body type and dealer, so ask for a written quote.`
    : `The ${full} costs ${range} (ex-showroom).`);
  if (local && base) s.push(`In Hyderabad, the ${top && top !== base ? "base version" : "on-road price"} ${top && top !== base ? "costs" : "is"} about ${rupees(base.total)}${top && top !== base ? " on-road" : ""}, including ${base.evWaiver ? "registration" : "Telangana life tax, registration"} and insurance.`);
  if (!discontinued && priced.length > 1) {
    s.push(`We list ${priced.length} variants${fuels.length ? `, with ${list(fuels)} power` : ""}${!ev && gears.length === 2 ? ` and a choice of manual or automatic gearbox` : ""}.`);
  }

  // ── FAQs ──
  if (range) {
    const names = cheapest && dearest && cheapest !== dearest && cheapest.priceMin === v.priceMin && cheapest.name !== dearest.name
      ? ` The lowest-priced variant is the ${cheapest.name} at ${formatPrice(cheapest.priceMin)}, and the most expensive is the ${dearest.name} at ${formatPrice(dearest.priceMin)}.` : "";
    faqs.push(discontinued
      ? { question: `Is the ${full} still on sale in India?`, answer: `No. The ${full} is no longer sold new by the manufacturer. Its last listed price was ${range} (ex-showroom). You may still find used examples or leftover dealer stock.` }
      : { question: `What is the price of the ${full}?`, answer: `The ${full} is priced at ${v.type === "COMMERCIAL" ? "approximately " : ""}${range} (ex-showroom).${names} Ex-showroom prices do not include road tax, registration or insurance.` });
  }
  if (local && base) {
    faqs.push({
      question: `What is the on-road price of the ${full} in Hyderabad?`,
      answer: `About ${rupees(base.total)}${top && top !== base ? ` for the base version, going up to about ${rupees(top.total)} for the top version` : ""}. This is our estimate and includes ${base.evWaiver ? "registration, the road safety cess and insurance" : "Telangana life tax, registration, the road safety cess and insurance"}.`,
    });
    faqs.push({
      question: `How much road tax do I pay on the ${full} in Telangana?`,
      answer: base.evWaiver && evWaiverActive()
        ? `Nothing, if it is registered in Telangana by 31 December 2026. Until then the state charges no life tax or registration fee on electric vehicles. After that date tax may apply, unless the state extends the waiver.`
        : `Telangana charges a one-time life tax of ${Math.round(base.lifeTaxRate * 100)}% on the base ${v.name}, which is about ${rupees(base.lifeTax)}.${top && top.lifeTaxRate !== base.lifeTaxRate ? ` The rate goes up to ${Math.round(top.lifeTaxRate * 100)}% on the costliest version.` : ""}`,
    });
  }
  if (!discontinued && !ev && kind === "car" && fuels.length && gears.length) {
    faqs.push({
      question: `Which engine and gearbox options does the ${full} have?`,
      answer: `The variants we list come with ${list(fuels)} power and ${gears.length === 2 ? "a choice of manual or automatic gearboxes" : `${gears[0] === "automatic" ? "an automatic" : "a manual"} gearbox`}.${gears.length === 2 && cheapestAuto ? ` The lowest-priced automatic is the ${cheapestAuto.name} at ${formatPrice(cheapestAuto.priceMin)} (ex-showroom).` : ""}`,
    });
  }
  if (!discontinued && v.priceMin) {
    const near = await prisma.vehicle.findMany({
      where: {
        status: "PUBLISHED", type: v.type as "CAR", id: { not: v.id }, brandId: { not: v.brandId }, availabilityStatus: { not: "discontinued" },
        priceMin: { gte: v.priceMin * 0.8, lte: v.priceMin * 1.2 }, ...(v.bodyType ? { bodyType: v.bodyType } : {}),
      },
      select: { name: true, priceMin: true, brand: { select: { name: true } } },
      orderBy: { viewCount: "desc" }, take: 4,
    }).catch(() => []);
    if (near.length >= 2) {
      faqs.push({
        question: `What else can I buy at a similar price to the ${full}?`,
        answer: `Models with a similar starting price include the ${list(near.map((n) => `${fullVehicleName(n)} (from ${formatPrice(n.priceMin)})`))}. Prices are ex-showroom.`,
      });
    }
  }
  return { summary: s.join(" "), faqs };
}

/** Editor-written FAQs first, then ours, skipping any question already answered. */
export function mergeFaqs(own: Faq[], generated: Faq[]): Faq[] {
  const key = (q: string) => q.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const seen = new Set(own.map((f) => key(f.question)));
  return [...own.map(({ question, answer }) => ({ question, answer })), ...generated.filter((f) => !seen.has(key(f.question)))];
}
