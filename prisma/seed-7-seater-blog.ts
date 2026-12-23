// Buying guide: every 6, 7 and 8-seat car in our catalogue, built from the database when this runs.
// Seat counts come from Vehicle.seatingCapacity (see prisma/seed-seating-capacity.ts) and from
// variant names such as "7S" or "6-Seater". Hyderabad on-road figures are estimates (lib/onroad-telangana).
// Usage: npx tsx --env-file .env prisma/seed-7-seater-blog.ts [--apply]
import { PrismaClient } from "@prisma/client";
import { withAnswers, articleFaqs } from "../lib/article-answers";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { onRoadHyderabad } from "../lib/onroad-telangana";
import { vehicleTypeToPath } from "../lib/indexnow";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const LAKH = 100_000, CRORE = 100 * LAKH;
const AT = "2026-12-28T09:30:00+05:30";
const SLUG = "best-7-seater-cars-india-price-list-december-2026";

const table = (head: string[], rows: (string | number)[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const price = (n: number) => (n >= CRORE ? `₹${(n / CRORE).toFixed(2)} crore` : `₹${(n / LAKH).toFixed(2)} lakh`);
const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type Var = { name: string; priceMin: number | null; engine: string | null };
type Veh = { id: string; slug: string; name: string; type: string; isElectric: boolean; engine: string | null; priceMin: number | null; seatingCapacity: number | null; featuredImage: string | null; availabilityStatus: string; category: { name: string } | null; brand: { name: string; slug: string }; variants: Var[] };
const url = (v: Veh) => `/${vehicleTypeToPath(v.type)}/${v.brand.slug}/${v.slug}`;
const a = (v: Veh) => `<a href="${url(v)}">${v.brand.name} ${v.name}</a>`;

// Seat layouts we can state with confidence; everything else is read from the data.
const LAYOUT: Record<string, string> = {
  "mahindra-bolero": "7 (side-facing rear seats)", "mahindra-bolero-neo": "7 (side-facing rear seats)",
  "maruti-suzuki-xl6": "6 (captain seats)", "maruti-suzuki-invicto": "7 or 8", "toyota-innova-hycross": "7 or 8",
  "toyota-innova-crysta": "7 or 8", "citroen-aircross": "5 or 7", "jeep-meridian": "5 or 7", "land-rover-discovery-sport": "5 or 7",
  "mercedes-benz-eqs-suv": "5 or 7", "kia-carens-clavis": "6 or 7", "tata-safari": "6 or 7", "mahindra-scorpio-n": "6 or 7",
  "bmw-x7": "6 or 7", "lexus-lm": "4 or 7", "byd-emax-7": "6 or 7",
};
const seatMark = (n: string) => [...n.matchAll(/\b([4-9])\s*-?\s*(?:s|str|seats?|seater)\b/gi)].map((m) => +m[1]);

(async () => {
  const all = (await prisma.vehicle.findMany({
    where: { status: "PUBLISHED", type: { in: ["CAR", "EV"] } },
    select: { id: true, slug: true, name: true, type: true, isElectric: true, engine: true, priceMin: true, seatingCapacity: true, featuredImage: true, availabilityStatus: true, category: { select: { name: true } }, brand: { select: { name: true, slug: true } }, variants: { where: { status: "PUBLISHED", priceMin: { gt: 0 } }, select: { name: true, priceMin: true, engine: true }, orderBy: { priceMin: "asc" } } },
  })) as unknown as Veh[];

  const rows = all.filter((v) => v.availabilityStatus !== "discontinued").map((v) => {
    const big = v.variants.filter((x) => seatMark(x.name).some((s) => s >= 6));
    if (!big.length && !((v.seatingCapacity ?? 0) >= 6)) return null;
    const x = big[0] ?? v.variants[0];
    const from = x?.priceMin ?? v.priceMin;
    if (!from) return null;
    const marks = [...new Set(v.variants.flatMap((y) => seatMark(y.name)))].sort();
    const viaVariant = !!big.length && (v.seatingCapacity ?? 0) < 6;
    const nums = viaVariant ? [v.seatingCapacity ?? 5, ...marks.filter((m) => m >= 6)] : marks.length ? marks : [v.seatingCapacity!];
    const seats = LAYOUT[v.slug] ?? [...new Set(nums)].sort().join(" or ");
    const max = Math.max(...nums, v.seatingCapacity ?? 0);
    const onroad = onRoadHyderabad(from, "car", { electric: v.isElectric, engine: x?.engine ?? v.engine, now: new Date("2027-01-02") }).total;
    return { v, from, seats, onroad, viaVariant, max };
  }).filter((r): r is NonNullable<typeof r> => !!r).sort((p, q) => p.from - q.from);

  const ice = rows.filter((r) => !r.v.isElectric), ev = rows.filter((r) => r.v.isElectric);
  const band = (lo: number, hi: number) => ice.filter((r) => r.from >= lo && r.from < hi);
  const sec = (l: typeof rows) => table(["Car", "Seats", "6/7-seat version from (ex-showroom)", "Hyderabad on-road (est.)"], l.map((r) => [a(r.v), r.seats, price(r.from), rupees(r.onroad)]));
  const b1 = band(0, 15 * LAKH), b2 = band(15 * LAKH, 30 * LAKH), b3 = band(30 * LAKH, CRORE), b4 = band(CRORE, Infinity);
  const top = ice.find((r) => r.max >= 7)!, topEv = ev.find((r) => r.max >= 7);
  const mpvs = ["maruti-suzuki-ertiga", "kia-carens-clavis", "toyota-innova-hycross"].map((s) => rows.find((r) => r.v.slug === s)?.v).filter((v): v is Veh => !!v);
  const sealion = all.find((v) => v.slug === "byd-sealion-7");
  if (!top || b1.length < 4) throw new Error("too few rows");
  const viaVariant = rows.filter((r) => r.viaVariant).map((r) => r.v);

  const title = `${rows.length} Best 7-Seater Cars in India With Hyderabad On-Road Prices (December 2026)`;
  const excerpt = `7-seaters start at ${price(top.from)} with the ${top.v.brand.name} ${top.v.name}. Every 6, 7 and 8-seat car in our catalogue by price, with Hyderabad on-road estimates.`;
  const body = `
<p>A 7-seater is the car Indian families buy when parents, grandparents and children travel together. Our catalogue has ${rows.length} cars with six, seven or eight seats on sale right now, from the ${a(top.v)}, the cheapest 7-seater at ${price(top.from)}, up to luxury SUVs and MPVs costing over ₹1 crore. Here they are by price, with the starting price of the 6 or 7-seat version.</p>
<h2>7-seaters under ₹15 lakh</h2>
${sec(b1)}
${b2.length ? `<h2>7-seaters from ₹15 lakh to ₹30 lakh</h2>\n${sec(b2)}` : ""}
${b3.length ? `<h2>7-seaters from ₹30 lakh to ₹1 crore</h2>\n${sec(b3)}` : ""}
${b4.length ? `<h2>Luxury 7-seaters above ₹1 crore</h2>\n${sec(b4)}` : ""}
${ev.length ? `<h2>Electric 7-seaters</h2>\n${sec(ev)}\n<p>On-road prices for electric cars include the life tax that applies once Telangana's EV road tax waiver ends on 31 December 2026. See our report on the <a href="/blog/telangana-ev-road-tax-waiver-ends-december-2026-hyderabad">waiver deadline</a>: registering before then can save a lot.</p>` : ""}
<p><em>Prices are ex-showroom from our catalogue as of 23 December 2026. "Seats" shows the layouts offered; where a model is sold with five or seven seats, the price is for the cheapest 6 or 7-seat version. Hyderabad on-road figures are our estimates for an individual buyer, including life tax, registration, road safety cess and insurance. Ask the dealer for the exact figure.</em></p>
<h2>MPV or SUV?</h2>
<ul>
<li><strong>MPVs</strong> such as ${mpvs.map((v) => a(v)).join(", ").replace(/, ([^,]+)$/, " and $1")} are built around space. The third row is easier to climb into and roomier, and most have AC vents for every row.</li>
<li><strong>SUVs</strong> give more ground clearance and road presence, but in many of them the third row is best for children or short trips. Some, such as the Citroen Aircross and Jeep Meridian, are really 5+2 seaters.</li>
<li><strong>Captain seats</strong> (two separate middle-row seats, making it a 6-seater) are more comfortable and give an aisle to the third row. A bench seats one more person.</li>
</ul>
<h2>What to check at the showroom</h2>
<ul>
<li><strong>Sit in the third row yourself</strong>, with the middle row set for an adult. Check knee room and headroom.</li>
<li><strong>Boot space with all seats up.</strong> Many 7-seaters fit only a couple of soft bags when all three rows are in use.</li>
<li><strong>Third-row AC vents and seatbelts.</strong> Check every seat has a three-point seatbelt and that air reaches the back.</li>
<li><strong>Child seats.</strong> Check which rows have ISOFIX mounts if you use a child seat.</li>
<li><strong>The variant you can afford.</strong> On some models the seven-seat layout comes only on higher variants, so compare the price of the exact version.</li>
</ul>
<h2>Before you buy</h2>
<p>Book a test drive with the whole family and try getting in and out of the third row. Many brands raise prices in January, so ask about December offers. If you are buying for taxi or fleet use, ask about the commercial-registration versions some makers sell.</p>`;
  const quick = `The cheapest 7-seater car in our catalogue is the ${top.v.brand.name} ${top.v.name} at ${price(top.from)} (ex-showroom), about ${rupees(top.onroad)} on-road in Hyderabad. ${b1.filter((r) => r.max >= 7).length} seven-seaters start under ₹15 lakh.`;
  const faqs = [
    { question: "Which is the cheapest 7-seater car in India?", answer: `In our catalogue, the ${top.v.brand.name} ${top.v.name} at ${price(top.from)} ex-showroom, about ${rupees(top.onroad)} on-road in Hyderabad.` },
    { question: "Which 7-seater cars cost under ₹15 lakh?", answer: `${b1.filter((r) => r.max >= 7).map((r) => `${r.v.brand.name} ${r.v.name}`).join(", ")}, by starting price of the 7-seat version.` },
    topEv
      ? { question: "Which is the cheapest electric 7-seater?", answer: `In our catalogue, the ${topEv.v.brand.name} ${topEv.v.name} at ${price(topEv.from)} ex-showroom.${sealion ? " Note that the BYD Sealion 7 is a five-seater: the 7 is part of its name, not its seat count." : ""}` }
      : { question: "Is a 7-seater SUV better than an MPV?", answer: "An MPV usually has a roomier, easier-to-reach third row. An SUV gives more ground clearance, but its third row is often best for children." },
  ];

  const content = withAnswers(body.trim(), quick, faqs);
  if (articleFaqs(sanitizeArticleHtml(content)).length !== faqs.length) throw new Error("FAQ check failed");
  for (const m of content.matchAll(/href="\/(news|blog)\/([^"]+)"/g)) {
    const hit = m[1] === "news" ? await prisma.news.findUnique({ where: { slug: m[2] } }) : await prisma.blog.findUnique({ where: { slug: m[2] } });
    if (!hit) throw new Error(`broken link ${m[0]}`);
  }
  const exists = await prisma.blog.findUnique({ where: { slug: SLUG }, select: { id: true } });
  const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  console.log(`${exists ? "SKIP" : APPLY ? "create" : "would create"} | ${AT.slice(0, 16)} IST | ${words}w | title ${title.length} | excerpt ${excerpt.length} | cover ${top.v.featuredImage ? "y" : "n"} | ${SLUG}`);
  console.log(`Included via variant names only: ${viaVariant.map((v) => v.slug).join(", ") || "none"}`);
  if (!APPLY && process.env.SHOW) console.log(content.replace(/<\/(tr|h2|p|li)>/g, "\n").replace(/<\/td>/g, " | ").replace(/<[^>]+>/g, "").replace(/\n\s*\n/g, "\n"));
  if (!exists && APPLY) await prisma.blog.create({ data: { title, slug: SLUG, excerpt, content, coverImage: top.v.featuredImage, author: "TestDriveFirst Editorial", tags: ["7 seater cars", "family cars", "MPV", "SUV", "Hyderabad"], status: "PUBLISHED", publishedAt: new Date(AT), vehicleId: top.v.id, type: "guide" } });
  if (!APPLY) console.log("Dry run. Re-run with --apply.");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
