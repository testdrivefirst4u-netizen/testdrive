// Adds photos to news/blog articles that were published without a cover. Every photo comes from the
// maker's (or official distributor's) own website, or from our vehicle catalogue.
// Only fills empty covers and never adds the same inline photo twice, so it is safe to run again.
// Usage: npx tsx --env-file .env prisma/add-article-images.ts <preview-dir> [--apply]
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import sharp, { type Sharp } from "sharp";
import { imagekit } from "../lib/imagekit";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const OUT = process.argv[2];
if (!OUT || OUT.startsWith("--")) throw new Error("Give a preview folder as the first argument");

const TRIUMPH = "https://media.triumphmotorcycles.co.uk/image/upload/c_limit,w_1600/f_jpg/q_85/v1/";
const EICHER = "https://www.eichertrucksandbuses.com/assets/img/";
const HONDA = "https://edge.sitecorecloud.io/hondamotorc388f-hmsi8ece-prodb777-e813/media/Project/HONDA2WI/honda2wheelersindia";
const CATALOGUE = "https://ik.imagekit.io/ojtwsqpyl/tr:f-jpg/walley/vehicles/";
const W = 1600, H = 900;

type Box = { left: number; top: number; width: number; height: number };
type Shot = { url: string; crop?: Box; mode?: "cover" | "studio" | "blur"; label?: string };
type Inline = Shot & { key: string; alt: string; caption: string; before: string };
type Job = { kind: "news" | "blog"; slug: string; cover: Shot; inline?: Inline[]; replace?: [string, string][] };

const UDO: Shot = { url: "https://mahindralastmilemobility.com/assets/front/images/udo/desktop-new-banner2.png", crop: { left: 0, top: 0, width: 1140, height: 800 }, mode: "blur" };

const JOBS: Job[] = [
  { kind: "news", slug: "mercedes-benz-glc-electric-launched-price-range-india", cover: { url: "https://www.mercedes-benz.co.in/content/dam/hq/passengercars/cars/glc/glc-suv-x540-pi/pad/model-overview/07-2025/images/mercedes-benz-glc-x540-pad-model-overview-696x392-07-2025.png" } },
  {
    kind: "news", slug: "triumph-tiger-900-2027-india-prices-gt-gt-pro-rally-pro",
    cover: { url: TRIUMPH + "Tiger_900_Rally_Pro_MY27_01202_JP_ggidfd.jpg", crop: { left: 0, top: 190, width: 1600, height: 900 } },
    inline: [{ key: "tiger-900-gt-pro", url: TRIUMPH + "Tiger_900_GT_Pro_MY27_60105_JP_haicnp.jpg", crop: { left: 0, top: 200, width: 1600, height: 900 }, alt: "2027 Triumph Tiger 900 GT Pro", caption: "Tiger 900 GT Pro. Photo: Triumph Motorcycles", before: "<h2>What's new</h2>" }],
    replace: [
      ["Triumph has not yet said when bookings or deliveries start in India; the bikes reach UK dealers in February 2027.", "Bookings are open at Triumph dealers across India and deliveries will begin in 2027, The Bike Junction reports. The bikes reach UK dealers in February 2027."],
      [".</em></p>", `; <a href="https://thebikejunction.com/news/2027-triumph-tiger-900-price-launch-features-india" rel="nofollow noopener" target="_blank">The Bike Junction, 2027 Triumph Tiger 900 launched in India</a>.</em></p>`],
    ],
  },
  { kind: "news", slug: "tromox-mc10-electric-dirt-bike-launched-price-range", cover: { url: "https://motohaus.in/wp-content/uploads/2026/09/Copy-of-FC-scaled.png", mode: "studio" } },
  { kind: "news", slug: "honda-qc3-electric-scooter-reaches-showrooms-deliveries-soon", cover: { url: "https://www.honda2wheelersindia.com/content/dam/e2w/apac/india/products/qc3/banner-desktop/qc3secondbanner2x.jpg" } },
  { kind: "news", slug: "used-vehicle-sales-go-online-from-jan-1-2027-10-day-reclaim-window-for-sellers", cover: { url: CATALOGUE + "maruti-suzuki-swift/maruti-suzuki-swift-exterior-3_vYj4uhE4O.avif" } },
  { kind: "news", slug: "triumph-trident-800-launched-in-india-at-1095-lakh", cover: { url: TRIUMPH + "Trident_800_OE_MY26_03092_JP_w37z5h.jpg", crop: { left: 0, top: 115, width: 1600, height: 900 } } },
  { kind: "news", slug: "honda-adv160-deliveries-begin-india-price-features", cover: { url: HONDA + "/scooter/adv160-new/Honda-ADV160-PLP.png", mode: "studio" } },
  { kind: "news", slug: "three-wheeler-sales-november-2026-bajaj-mahindra-tvs-electric-autos", cover: UDO },
  { kind: "news", slug: "mahindra-beacon-electric-suv-be-07-unveil-11-january-2027", cover: { url: "https://www.mahindraelectricsuv.com/dw/image/v2/BKRC_PRD/on/demandware.static/-/Library-Sites-eSUVSharedLibrary/default/dwd324b9e4/BEACON/beacon-teaser-banner-wide.jpg", crop: { left: 214, top: 0, width: 1707, height: 960 } } },
  // We found no official X350T photo, so the closest bike is used with its name written on the picture.
  { kind: "news", slug: "harley-davidson-x350t-india-launch-january-2027", cover: { url: "https://www.harley-davidson.com/ctfasset/5vy1mse9fkav/6ZoxuVPWYS9A71J4aY3Nnq/9429ccf265bc5ec7d3a22f4382117cc0/X440_T_Header_1600X960_px__1_.jpg", label: "Harley-Davidson X440 T shown for reference, not the X350T" } },
  {
    kind: "news", slug: "eicher-pro-7000-heavy-duty-truck-range-launched-india", cover: { url: EICHER + "Pro-7048.png", mode: "studio" },
    inline: [{ key: "eicher-pro-7000-range", url: EICHER + "eicher-landing-7000-web-large.png", mode: "blur", alt: "Eicher Pro 7000 heavy-duty truck range", caption: "The Eicher Pro 7000 range. Photo: Eicher Trucks and Buses", before: "<h2>Engine and cab</h2>" }],
  },
  { kind: "blog", slug: "ex-showroom-vs-on-road-price-explained", cover: { url: CATALOGUE + "maruti-suzuki-swift/maruti-suzuki-swift-exterior-1_HQb-qQ37v.avif" } },
  { kind: "blog", slug: "test-drive-checklist-what-to-check", cover: { url: CATALOGUE + "tata-nexon/tata-nexon-interior-7_Dm9EeVGf3.jpg" } },
  {
    kind: "blog", slug: "best-electric-autos-india-2026-price-range-hyderabad-permit",
    cover: { url: "https://bau-p-001.sitecorecontenthub.cloud/api/public/content/prod-120494-wego-p50-02", mode: "blur" },
    inline: [{ ...UDO, key: "mahindra-udo-electric-auto", alt: "Mahindra UDO electric auto", caption: "Mahindra UDO. Photo: Mahindra Last Mile Mobility", before: "<h2>Which one suits you</h2>" }],
  },
];

async function render(s: Shot): Promise<Buffer> {
  const r = await fetch(s.url, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36" }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`${r.status} ${s.url}`);
  let src: Buffer = Buffer.from(await r.arrayBuffer());
  if (s.crop) src = await sharp(src).extract(s.crop).toBuffer();
  let img: Sharp;
  if (s.mode === "studio") {
    // Cut-out photo: trim the empty edges and place it on a soft grey background
    const cut = await sharp(src).trim().resize(1240, 690, { fit: "inside" }).png().toBuffer();
    const bg = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#d5dde8"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    img = sharp(bg).composite([{ input: cut, gravity: "centre" }]);
  } else if (s.mode === "blur") {
    // Photo is not wide enough: show all of it over a blurred copy of itself
    const back = await sharp(src).flatten({ background: "#fff" }).resize(W, H, { fit: "cover" }).blur(40).toBuffer();
    img = sharp(back).composite([{ input: await sharp(src).resize(W, H, { fit: "inside" }).toBuffer(), gravity: "centre" }]);
  } else img = sharp(src).flatten({ background: "#fff" }).resize(W, H, { fit: "cover" });
  if (s.label) {
    const flat = await img.png().toBuffer();
    img = sharp(flat).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}"><rect x="330" y="730" width="940" height="60" rx="30" fill="#0f172a" fill-opacity="0.85"/><text x="800" y="769" font-family="Arial, sans-serif" font-size="28" fill="#fff" text-anchor="middle">${s.label}</text></svg>`) }]);
  }
  return img.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

const upload = async (buf: Buffer, name: string) =>
  (await imagekit.upload({ file: buf, fileName: `${name}.jpg`, folder: "/walley/news", useUniqueFileName: true, tags: ["article"] })).url;

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const j of JOBS) {
    const table = j.kind === "news" ? prisma.news : (prisma.blog as unknown as typeof prisma.news);
    const row = await table.findUnique({ where: { slug: j.slug }, select: { id: true, coverImage: true, content: true } });
    if (!row) { console.log("MISSING", j.slug); continue; }
    try {
      const data: { coverImage?: string; content?: string } = {};
      let content = row.content;
      for (const [from, to] of j.replace ?? []) {
        if (content.includes(to)) continue;
        if (content.split(from).length !== 2) throw new Error(`text to replace not found exactly once: ${from.slice(0, 50)}`);
        content = content.replace(from, () => to);
      }
      for (const i of j.inline ?? []) {
        if (content.includes(`alt="${i.alt}"`)) continue;
        if (!content.includes(i.before)) throw new Error(`heading not found: ${i.before}`);
        const buf = await render(i);
        fs.writeFileSync(path.join(OUT, `${j.slug.slice(0, 40)}--inline.img`), buf);
        const url = APPLY ? await upload(buf, i.key) : "PREVIEW";
        content = content.replace(i.before, () => `<figure><img src="${url}" alt="${i.alt}" loading="lazy" /><figcaption>${i.caption}</figcaption></figure>\n${i.before}`);
      }
      if (!row.coverImage) {
        const buf = await render(j.cover);
        fs.writeFileSync(path.join(OUT, `${j.slug.slice(0, 40)}.img`), buf);
        data.coverImage = APPLY ? await upload(buf, j.slug.slice(0, 60)) : "PREVIEW";
      }
      if (content !== row.content) data.content = content;
      if (APPLY && Object.keys(data).length) await table.update({ where: { id: row.id }, data });
      console.log(APPLY ? "saved" : "ready", j.slug, Object.keys(data).join("+") || "(nothing to do)");
    } catch (e) { console.log("FAILED", j.slug, e instanceof Error ? e.message : e); }
  }
}
main()
  .then(() => 0, (e) => { console.error(e); return 1; })
  .then(async (code) => { await prisma.$disconnect(); process.exit(code); }); // exit: open image connections would keep it running
