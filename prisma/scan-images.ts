// Scans every vehicle gallery image for problems: broken URLs, black bands (letterboxing /
// partially rendered frames), extreme aspect ratios. Writes a report to prisma/data/oem/.
// Usage: npx tsx --env-file .env prisma/scan-images.ts
import { writeFileSync } from "fs";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const W = 160;
const DARK = 14; // luminance below this counts as black

type Row = { id: string; vehicle: string; sortOrder: number; type: string; url: string };
type Result = Row & { ok: boolean; status?: number; aspect?: number; blackCols?: number; blackRows?: number; darkFrac?: number; problem?: string };

async function analyse(r: Row): Promise<Result> {
  const sep = r.url.includes("?") ? "&" : "?";
  try {
    const res = await fetch(`${r.url}${sep}tr=w-${W},f-png`);
    if (!res.ok) return { ...r, ok: false, status: res.status, problem: `HTTP ${res.status}` };
    const buf = Buffer.from(await res.arrayBuffer());
    const { data, info } = await sharp(buf).flatten({ background: "#ffffff" }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info;
    const lum = (x: number, y: number) => data[y * w + x];
    let blackCols = 0, blackRows = 0, dark = 0;
    for (let x = 0; x < w; x++) { let d = 0; for (let y = 0; y < h; y++) if (lum(x, y) < DARK) d++; if (d / h > 0.97) blackCols++; }
    for (let y = 0; y < h; y++) { let d = 0; for (let x = 0; x < w; x++) if (lum(x, y) < DARK) d++; if (d / w > 0.97) blackRows++; }
    for (let i = 0; i < data.length; i++) if (data[i] < DARK) dark++;
    const out: Result = { ...r, ok: true, aspect: +(w / h).toFixed(2), blackCols: +(blackCols / w).toFixed(2), blackRows: +(blackRows / h).toFixed(2), darkFrac: +(dark / data.length).toFixed(2) };
    const p: string[] = [];
    if (out.blackCols! >= 0.12) p.push(`black side band ${Math.round(out.blackCols! * 100)}%`);
    if (out.blackRows! >= 0.15) p.push(`black top/bottom band ${Math.round(out.blackRows! * 100)}%`);
    if (out.aspect! < 0.9) p.push(`portrait/tall (${out.aspect})`);
    if (out.aspect! > 3) p.push(`very wide (${out.aspect})`);
    if (out.darkFrac! > 0.6) p.push(`mostly black (${Math.round(out.darkFrac! * 100)}%)`);
    if (p.length) out.problem = p.join("; ");
    return out;
  } catch (e) {
    return { ...r, ok: false, problem: `fetch/decode failed: ${(e as Error).message}` };
  }
}

(async () => {
  const imgs = await prisma.vehicleImage.findMany({ select: { id: true, url: true, type: true, sortOrder: true, vehicle: { select: { slug: true, status: true } } } });
  const rows: Row[] = imgs.filter((i) => i.vehicle?.status === "PUBLISHED").map((i) => ({ id: i.id, vehicle: i.vehicle!.slug, sortOrder: i.sortOrder, type: i.type, url: i.url }));
  console.log(`scanning ${rows.length} images`);
  const results: Result[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < rows.length) {
      const r = rows[next++];
      results.push(await analyse(r));
      if (results.length % 200 === 0) console.log(`  ${results.length}/${rows.length}`);
    }
  }));
  const bad = results.filter((r) => r.problem).sort((a, b) => a.vehicle.localeCompare(b.vehicle) || a.sortOrder - b.sortOrder);
  const file = `prisma/data/oem/image-scan-${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(file, JSON.stringify(bad, null, 1));
  const byVehicle = new Map<string, number>();
  bad.forEach((b) => byVehicle.set(b.vehicle, (byVehicle.get(b.vehicle) ?? 0) + 1));
  console.log(`\n${bad.length} flagged of ${results.length} across ${byVehicle.size} vehicles -> ${file}`);
  const kinds: Record<string, number> = {};
  bad.forEach((b) => b.problem!.split("; ").forEach((k) => { const key = k.replace(/[\d.%()]+/g, "").trim(); kinds[key] = (kinds[key] ?? 0) + 1; }));
  console.log(kinds);
  const cover = bad.filter((b) => b.sortOrder === 0);
  console.log(`flagged first (cover) images: ${cover.length}`, cover.map((c) => `${c.vehicle}: ${c.problem}`));
})().finally(() => prisma.$disconnect());
