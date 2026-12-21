// Run the AI news / Top 10 writers by hand.
//   npx tsx --env-file .env prisma/run-auto-content.ts news [count] [--dry]
//   npx tsx --env-file .env prisma/run-auto-content.ts top10 [cars|bikes|ev|threewheelers|commercial ...] [--dry]
//   npx tsx --env-file .env prisma/run-auto-content.ts prices [count] [--dry]   (catalogue price check)
//   npx tsx --env-file .env prisma/run-auto-content.ts launches [--dry]         (new-launch finder)
import { runAutoNews } from "../lib/auto-news";
import { writeTopTen, TOP_TEN, type TopTenKind } from "../lib/top-ten";
import { nextSlots } from "../lib/ai-writer";
import { checkPrices, findLaunches } from "../lib/vehicle-updates";

const args = process.argv.slice(2);
const apply = !args.includes("--dry");
const [mode, ...rest] = args.filter((a) => a !== "--dry");

(async () => {
  if (mode === "news") {
    console.log(JSON.stringify(await runAutoNews({ count: rest[0] ? Number(rest[0]) : undefined, apply }), null, 2));
  } else if (mode === "top10") {
    const kinds = (rest.length ? rest : Object.keys(TOP_TEN)) as TopTenKind[];
    const slots = await nextSlots("blog", kinds.length, [9.5], 60);
    const res = await Promise.allSettled(kinds.map((k, i) => writeTopTen(k, { publishAt: slots[i], apply })));
    res.forEach((r, i) => console.log(kinds[i], r.status === "fulfilled" ? JSON.stringify(r.value) : `FAILED ${r.reason}`));
  } else if (mode === "prices") {
    console.log(JSON.stringify(await checkPrices({ count: rest[0] ? Number(rest[0]) : undefined, apply }), null, 2));
  } else if (mode === "launches") {
    console.log(JSON.stringify(await findLaunches({ apply }), null, 2));
  } else {
    console.log("usage: news [count] | top10 [kinds...] | prices [count] | launches  (add --dry to skip saving)");
  }
  process.exit(0);
})();
