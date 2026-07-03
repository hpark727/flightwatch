import { runDailyPriceChecks } from "../src/lib/services/price-check";
import { prisma } from "../src/lib/prisma";

async function main() {
  const results = await runDailyPriceChecks();
  console.log(JSON.stringify({ checked: results.length, results }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
