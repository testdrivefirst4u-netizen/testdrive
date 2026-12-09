import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

const SITE_URL  = getSiteUrl();
const SITE_NAME = "TestDriveFirst"; // fixed brand: the old NEXT_PUBLIC_SITE_NAME env value is stale

export const revalidate = 43200; // 12h, matches sitemap.ts

// llms.txt (see https://llmstxt.org) — a plain-language index of the site for AI answer
// engines and assistants (ChatGPT, Claude, Perplexity, etc.) to quickly understand what this
// site is, how it's organized, and where to find authoritative pages to cite. This is a
// complement to robots.txt/sitemap.xml, not a replacement — those still control crawling.
export async function GET() {
  let vehicleCount = 0;
  let brandCount = 0;
  try {
    [vehicleCount, brandCount] = await Promise.all([
      prisma.vehicle.count({ where: { status: "PUBLISHED" } }),
      prisma.brand.count({ where: { status: "PUBLISHED" } }),
    ]);
  } catch {}

  const body = `# ${SITE_NAME}

> ${SITE_NAME} is an Indian car, bike, and EV marketplace: independent price, specification,
> and feature comparisons, real dealer test-drive booking, and buying tools (EMI calculator,
> insurance, loans). Content covers new car/bike/EV launches, used cars, and expert reviews.

${SITE_NAME} currently lists ${vehicleCount}+ vehicles across ${brandCount}+ brands (cars,
bikes, scooters, EVs, and commercial vehicles) for the Indian market. Prices are in Indian
Rupees (₹). Each vehicle page includes on-road/ex-showroom price ranges, variants, colours,
mileage/range, features, and dealer-sourced test-drive booking.

## Vehicles

- [Cars](${SITE_URL}/cars): New car listings, price, and specification comparisons.
- [Bikes & Scooters](${SITE_URL}/bikes): Two-wheeler listings and specifications.
- [Electric Vehicles](${SITE_URL}/ev): EVs with range, battery, and charging specs.
- [Commercial Vehicles](${SITE_URL}/commercial): Commercial vehicle listings.
- [Used Cars](${SITE_URL}/used-cars): Pre-owned car listings.
- [New Launches](${SITE_URL}/new-car-launches): Recently launched and upcoming vehicles.
- [Compare Vehicles](${SITE_URL}/compare): Side-by-side spec and price comparison.

## Hyderabad (on-road prices)

${SITE_NAME} is based in Hyderabad, Telangana, and publishes an on-road price page in Hyderabad for every
new car, bike, scooter and EV it lists, with variant-wise prices that include Telangana life tax
(13-21% for cars, 9-18% for two-wheelers, 0% for EVs until 31 Dec 2026), registration, road safety
cess and insurance. Free test drives in Hyderabad are booked through local dealers.

- [All on-road prices in Hyderabad](${SITE_URL}/hyderabad): Every model with its Hyderabad on-road price.
- Per-model page pattern: ${SITE_URL}/cars/<brand>/<model>/on-road-price-hyderabad (also /bikes/... and /ev/...).

## Tools

- [Book a Test Drive](${SITE_URL}/test-drive): Schedule a test drive through a local dealer.
- [EMI Calculator](${SITE_URL}/emi-calculator): Estimate monthly loan payments.
- [Car Loans](${SITE_URL}/car-loan): Financing information.
- [Insurance](${SITE_URL}/insurance): Vehicle insurance information.
- [Find a Dealer](${SITE_URL}/locate-dealer): Locate an authorized dealer.

## Content

- [Reviews](${SITE_URL}/reviews): Expert vehicle reviews.
- [News](${SITE_URL}/news): Automotive industry news.
- [Blog](${SITE_URL}/blog): Buying guides and long-form articles.

## Company

- [About](${SITE_URL}/about): About ${SITE_NAME}.
- [Dealers](${SITE_URL}/dealers): Dealer network information.
- [Contact](${SITE_URL}/contact): Contact details.

## Machine-readable references

- [Sitemap](${SITE_URL}/sitemap.xml): Full list of indexable URLs, updated every 12 hours.
- [RSS feed](${SITE_URL}/feed.xml): Latest articles and news.
- [Robots](${SITE_URL}/robots.txt): Crawler access rules.
`;

  return new NextResponse(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
