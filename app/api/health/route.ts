import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await withDbRetry(() => prisma.$queryRaw`SELECT 1`);
    return NextResponse.json(
      { ok: true },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
