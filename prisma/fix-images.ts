// Fixes problems found by scan-images.ts:
//  1. Images with black bands -> ImageKit auto-trim (path transform tr:t-true), re-verified.
//  2. Images that can't be decoded -> deleted.
//  3. Cover images (sortOrder 0) that are very wide banners / tall mobile crops / banded ->
//     swapped with the best-shaped exterior image of the same vehicle; featuredImage updated.
// Dry run by default. Writes a JSON backup of every change for manual revert.
// Usage: npx tsx --env-file .env prisma/fix-images.ts <scan.json> [--apply]
import { readFileSync, writeFileSync } from "fs";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const scanFile = process.argv[2];
if (!scanFile) throw new Error("pass the scan JSON path");

type Flag = { id: string; vehicle: string; sortOrder: number; url: string; ok: boolean; aspect?: number; blackCols?: number; blackRows?: number; problem?: string };
const flags: Flag[] = JSON.parse(readFileSync(scanFile, "utf8"));
const flagById = new Map(flags.map((f) => [f.id, f]));

const IK = /^(https:\/\/ik\.imagekit\.io\/[^/]+)\/(?!tr:)(.+)$/;
const trimUrl = (u: string) => u.replace(IK, "$1/tr:t-true/$2");
const hasBands = (f: Flag) => (f.blackCols ?? 0) >= 0.12 || (f.blackRows ?? 0) >= 0.15;

async function measure(url: string) {
  const sized = url.includes("/tr:") ? url.replace("/tr:t-true/", "/tr:t-true:w-160,f-png/") : url.replace(IK, "$1/tr:w-160,f-png/$2");
  const res = await fetch(sized);
  if (!res.ok) return null;
  const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).flatten({ background: "#fff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let bc = 0, br = 0;
  for (let x = 0; x < w; x++) { let d = 0; for (let y = 0; y < h; y++) if (data[y * w + x] < 14) d++; if (d / h > 0.97) bc++; }
  for (let y = 0; y < h; y++) { let d = 0; for (let x = 0; x < w; x++) if (data[y * w + x] < 14) d++; if (d / w > 0.97) br++; }
  return { aspect: w / h, blackCols: bc / w, blackRows: br / h };
}

(async () => {
  const backup: { action: string; id?: string; vehicle?: string; before: unknown }[] = [];
  const stats = { trimmed: 0, trimFailedDeleted: 0, deletedBroken: 0, coversSwapped: 0, featuredUpdated: 0 };

  // 1 + 2: per-image fixes
  for (const f of flags) {
    if (!f.ok) {
      console.log(`delete broken ${f.vehicle}#${f.sortOrder}`);
      backup.push({ action: "delete", id: f.id, vehicle: f.vehicle, before: await prisma.vehicleImage.findUnique({ where: { id: f.id } }) });
      if (APPLY) await prisma.vehicleImage.delete({ where: { id: f.id } });
      stats.deletedBroken++;
      continue;
    }
    if (!hasBands(f) || !IK.test(f.url)) continue;
    const t = trimUrl(f.url);
    const m = await measure(t);
    if (m && m.blackCols < 0.05 && m.blackRows < 0.08 && m.aspect > 0.5 && m.aspect < 4) {
      backup.push({ action: "trim", id: f.id, vehicle: f.vehicle, before: { url: f.url } });
      if (APPLY) await prisma.vehicleImage.update({ where: { id: f.id }, data: { url: t } });
      f.url = t; f.aspect = m.aspect; f.blackCols = m.blackCols; f.blackRows = m.blackRows;
      stats.trimmed++;
    } else {
      console.log(`trim didn't clean ${f.vehicle}#${f.sortOrder} -> delete`, m);
      backup.push({ action: "delete", id: f.id, vehicle: f.vehicle, before: await prisma.vehicleImage.findUnique({ where: { id: f.id } }) });
      if (APPLY) await prisma.vehicleImage.delete({ where: { id: f.id } });
      f.ok = false;
      stats.trimFailedDeleted++;
    }
  }

  // 3: covers
  const vehicles = [...new Set(flags.map((f) => f.vehicle))];
  for (const slug of vehicles) {
    const v = await prisma.vehicle.findUnique({ where: { slug }, select: { id: true, featuredImage: true, images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, type: true, sortOrder: true } } } });
    if (!v || !v.images.length) continue;
    const live = v.images.filter((i) => !(flagById.get(i.id)?.ok === false));
    if (!live.length) continue;
    const cover = live[0];
    const cf = flagById.get(cover.id);
    const coverBad = cf && (cf.aspect! < 1.15 || cf.aspect! > 2.6 || hasBands(cf));
    if (!coverBad) continue;
    // candidate: unflagged (good shape) image, exterior preferred
    const good = live.filter((i) => i.id !== cover.id && !flagById.has(i.id));
    const pick = good.find((i) => i.type === "exterior") ?? good.find((i) => i.type === "gallery");
    if (!pick) { console.log(`no better cover for ${slug} (${cf!.problem})`); continue; }
    console.log(`cover ${slug}: #${cover.sortOrder} (${cf!.problem}) <-> #${pick.sortOrder} ${pick.type}`);
    backup.push({ action: "swapCover", vehicle: slug, before: { cover: { id: cover.id, sortOrder: cover.sortOrder }, pick: { id: pick.id, sortOrder: pick.sortOrder }, featuredImage: v.featuredImage } });
    if (APPLY) {
      await prisma.vehicleImage.update({ where: { id: pick.id }, data: { sortOrder: cover.sortOrder } });
      await prisma.vehicleImage.update({ where: { id: cover.id }, data: { sortOrder: pick.sortOrder } });
    }
    stats.coversSwapped++;
    const oldCoverUrl = v.images.find((i) => i.id === cover.id)!.url;
    if (!v.featuredImage || v.featuredImage === oldCoverUrl || v.featuredImage === cf!.url || flags.some((f) => f.url === v.featuredImage || trimUrl(f.url) === v.featuredImage)) {
      if (APPLY) await prisma.vehicle.update({ where: { id: v.id }, data: { featuredImage: pick.url } });
      stats.featuredUpdated++;
    }
  }

  // featured images that point at a now-trimmed URL
  for (const b of backup.filter((x) => x.action === "trim")) {
    const before = (b.before as { url: string }).url;
    const n = APPLY ? (await prisma.vehicle.updateMany({ where: { featuredImage: before }, data: { featuredImage: trimUrl(before) } })).count : 0;
    if (n) stats.featuredUpdated += n;
  }

  const out = `prisma/data/oem/fix-images-backup-${Date.now()}.json`;
  if (APPLY) writeFileSync(out, JSON.stringify(backup, null, 1));
  console.log(stats, APPLY ? `backup: ${out}` : "Dry run. Re-run with --apply.");
})().finally(() => prisma.$disconnect());
