// Uploads official brand logos (prisma/data/oem/brand-logos.json) to ImageKit and sets Brand.logo
// for brands that have none. Raster logos get ImageKit auto-trim so padding doesn't shrink them.
// Usage: npx tsx --env-file .env prisma/import-brand-logos.ts [--apply]
import { readFileSync, existsSync } from "fs";
import { execFileSync } from "child_process";
import ImageKit from "imagekit";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY!,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY!,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT!,
});
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const logos: Record<string, { url: string | null; format: string }> = JSON.parse(readFileSync("prisma/data/oem/brand-logos.json", "utf8"));

async function getBytes(src: string): Promise<Buffer> {
  if (!/^https?:/.test(src)) {
    if (!existsSync(src)) throw new Error(`missing local file ${src}`);
    return readFileSync(src);
  }
  try {
    const r = await fetch(src, { headers: { "User-Agent": UA, Accept: "image/svg+xml,image/png,image/webp,image/jpeg,*/*" } });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
  } catch { /* fall through to curl */ }
  return execFileSync("curl", ["-sL", "--fail", "-A", UA, "-H", "Accept: image/svg+xml,image/png,image/webp,image/jpeg,*/*", src], { maxBuffer: 20 * 1024 * 1024 });
}

(async () => {
  const brands = await prisma.brand.findMany({ select: { id: true, slug: true, logo: true } });
  let done = 0;
  for (const [slug, l] of Object.entries(logos)) {
    const b = brands.find((x) => x.slug === slug);
    if (!b) { console.log(`!! no brand ${slug}`); continue; }
    if (b.logo) { console.log(`skip ${slug}: has logo`); continue; }
    if (!l.url) { console.log(`!! ${slug}: no logo url`); continue; }
    const buf = await getBytes(l.url);
    const isSvg = l.format === "svg" || buf.subarray(0, 200).toString().includes("<svg");
    const ext = isSvg ? "svg" : l.format === "jpg" ? "jpg" : l.format;
    if (buf.length < 100) { console.log(`!! ${slug}: tiny file (${buf.length} B)`); continue; }
    console.log(`${APPLY ? "upload" : "would upload"} ${slug} (${ext}, ${buf.length} B)`);
    if (!APPLY) continue;
    const up = await imagekit.upload({ file: buf, fileName: `${slug}-logo.${ext}`, folder: "/walley/brands", useUniqueFileName: true, tags: ["brand-logo", slug] });
    const url = isSvg ? up.url : up.url.replace(/^(https:\/\/ik\.imagekit\.io\/[^/]+)\//, "$1/tr:t-true/");
    await prisma.brand.update({ where: { id: b.id }, data: { logo: url, logoFileId: up.fileId } });
    done++;
  }
  console.log(APPLY ? `set ${done} logos` : "dry run");
})().finally(() => prisma.$disconnect());
