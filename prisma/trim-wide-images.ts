// Very wide images (mostly studio cut-outs on a wide transparent canvas): apply ImageKit auto-trim
// when it brings the aspect ratio into a normal range. Updates featuredImage that points at them.
// Usage: npx tsx --env-file .env prisma/trim-wide-images.ts <scan.json> [--apply]
import { readFileSync, writeFileSync } from "fs";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const flags: { id: string; vehicle: string; url: string; aspect?: number; ok: boolean }[] = JSON.parse(readFileSync(process.argv[2], "utf8"));
const IK = /^(https:\/\/ik\.imagekit\.io\/[^/]+)\/(?!tr:)(.+)$/;

(async () => {
  const backup: { id: string; before: string; after: string }[] = [];
  let skipped = 0;
  for (const f of flags.filter((x) => x.ok && (x.aspect ?? 0) > 2.6 && IK.test(x.url))) {
    const cur = await prisma.vehicleImage.findUnique({ where: { id: f.id }, select: { url: true } });
    if (!cur || !IK.test(cur.url)) continue; // deleted or already transformed
    const res = await fetch(cur.url.replace(IK, "$1/tr:t-true:w-300,f-png/$2"));
    if (!res.ok) { skipped++; continue; }
    const m = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    const a = m.width! / m.height!;
    if (a > 2.6 || a < 0.9) { skipped++; continue; }
    const after = cur.url.replace(IK, "$1/tr:t-true/$2");
    backup.push({ id: f.id, before: cur.url, after });
    if (APPLY) {
      await prisma.vehicleImage.update({ where: { id: f.id }, data: { url: after } });
      await prisma.vehicle.updateMany({ where: { featuredImage: cur.url }, data: { featuredImage: after } });
    }
  }
  if (APPLY) writeFileSync(`prisma/data/oem/trim-wide-backup-${Date.now()}.json`, JSON.stringify(backup, null, 1));
  console.log({ trimmed: backup.length, leftAsIs: skipped }, APPLY ? "applied" : "dry run");
})().finally(() => prisma.$disconnect());
