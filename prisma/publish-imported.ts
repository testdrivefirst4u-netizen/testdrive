// Publishes the vehicles created by an import run (DRAFT -> PUBLISHED), using its log file.
// Usage: npx tsx --env-file .env prisma/publish-imported.ts prisma/data/import-log-<stamp>.json
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const logPath = process.argv[2];
  if (!logPath) throw new Error("Pass the import log path");
  const { vehicles } = JSON.parse(readFileSync(logPath, "utf8")) as { vehicles: string[] };

  const res = await prisma.vehicle.updateMany({
    where: { id: { in: vehicles }, status: "DRAFT" },
    data: { status: "PUBLISHED" },
  });
  const byType = await prisma.vehicle.groupBy({
    by: ["type"],
    where: { id: { in: vehicles }, status: "PUBLISHED" },
    _count: true,
  });
  console.log(`Published ${res.count} of ${vehicles.length} logged vehicles.`);
  console.log(byType.map((t) => `${t.type}: ${t._count}`).join(", "));
}

main().finally(() => prisma.$disconnect());
