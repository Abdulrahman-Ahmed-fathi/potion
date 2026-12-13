import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { requireRole } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const guard = await requireRole("OWNER");
  if (!guard.ok) return guard.response;

  const sp = request.nextUrl.searchParams;
  const actor = sp.get("actor")?.trim() || "";
  const entityType = sp.get("entityType")?.trim() || "";
  const from = sp.get("from")?.trim() || "";
  const to = sp.get("to")?.trim() || "";
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const pageSize = Math.min(100, Math.max(10, Number(sp.get("pageSize") || 25) || 25));

  const where: Prisma.AdminActivityWhereInput = {};
  if (actor) {
    where.actorEmail = { contains: actor, mode: "insensitive" };
  }
  if (entityType && entityType !== "ALL") {
    where.entityType = entityType;
  }
  if (from || to) {
    where.createdAt = {};
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(0, 0, 0, 0);
        where.createdAt.gte = d;
      }
    }
    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        where.createdAt.lte = d;
      }
    }
  }

  const [items, total] = await Promise.all([
    prisma.adminActivity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.adminActivity.count({ where }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
