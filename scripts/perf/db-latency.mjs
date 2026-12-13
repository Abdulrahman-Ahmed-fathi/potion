// scripts/perf/db-latency.mjs
// Measures cold and warm database latency against PostgreSQL (Neon) using 20 timed SELECT 1 queries.

import { PrismaClient } from "@prisma/client";

async function measureLatency() {
  const prisma = new PrismaClient();
  const times = [];

  console.log("Measuring database latency (20 timed queries)...");

  try {
    for (let i = 1; i <= 20; i++) {
      const start = performance.now();
      await prisma.$queryRaw`SELECT 1 as ping`;
      const elapsed = performance.now() - start;
      times.push(elapsed);

      if (i === 1) {
        console.log(`Query  1 (Cold connection): ${elapsed.toFixed(2)} ms`);
      } else {
        process.stdout.write(`Query ${String(i).padStart(2)}: ${elapsed.toFixed(2)} ms${i % 5 === 0 ? "\n" : " | "}`);
      }
    }

    if (times.length < 20) return;

    const cold = times[0];
    const warm = times.slice(1).sort((a, b) => a - b);
    const sum = warm.reduce((acc, t) => acc + t, 0);
    const avg = sum / warm.length;
    const min = warm[0];
    const max = warm[warm.length - 1];
    const median = warm[Math.floor(warm.length / 2)];
    const p95 = warm[Math.floor(warm.length * 0.95)];

    console.log("\n--- DB LATENCY SUMMARY ---");
    console.log(`Cold connection (Query 1):  ${cold.toFixed(2)} ms`);
    console.log(`Warm queries (19 runs):`);
    console.log(`  Min:     ${min.toFixed(2)} ms`);
    console.log(`  Avg:     ${avg.toFixed(2)} ms`);
    console.log(`  Median:  ${median.toFixed(2)} ms`);
    console.log(`  P95:     ${p95.toFixed(2)} ms`);
    console.log(`  Max:     ${max.toFixed(2)} ms`);
    console.log("--------------------------");
  } catch (err) {
    console.error("Error during latency measurement:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

measureLatency();
