import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const rows = await prisma.$queryRaw`
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `;

  if (!Array.isArray(rows) || rows.length === 0) {
    console.error("No tables found in public schema.");
    process.exitCode = 1;
    return;
  }

  const disabled = rows.filter((row) => !row.rowsecurity);

  console.log(`Checked ${rows.length} table(s) in public schema.`);
  if (disabled.length > 0) {
    console.error("Tables with RLS disabled:");
    for (const row of disabled) {
      console.error(`  - ${row.tablename}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log("All tables in public schema have RLS enabled.");
}

main()
  .catch((err) => {
    console.error("Failed to check RLS status:", err?.message || err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
