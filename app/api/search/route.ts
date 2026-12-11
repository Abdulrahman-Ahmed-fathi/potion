import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activeBundleWindowWhere } from "@/lib/products";
import { checkRateLimit, getClientIp, retryAfterSeconds } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    if (ip) {
      const key = `search:${ip}`;
      if (!checkRateLimit(key, 60, 60_000)) {
        return NextResponse.json(
          { error: "Too many search requests. Please slow down." },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfterSeconds(key)) },
          }
        );
      }
    }

    const q = request.nextUrl.searchParams.get("q")?.trim() || "";
    if (q.length < 2) {
      return NextResponse.json({ products: [], brands: [] });
    }

    const [products, brands] = await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          AND: [activeBundleWindowWhere()],
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { nameAr: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { descriptionAr: { contains: q, mode: "insensitive" } },
            { brand: { name: { contains: q, mode: "insensitive" } } },
            { brand: { nameAr: { contains: q, mode: "insensitive" } } },
          ],
        },
        select: {
          id: true,
          name: true,
          nameAr: true,
          slug: true,
          price: true,
          comparePrice: true,
          imageUrl: true,
          type: true,
          brand: {
            select: { name: true, nameAr: true, slug: true, isOwn: true },
          },
        },
        take: 6,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      }),
      prisma.brand.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { nameAr: { contains: q, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          nameAr: true,
          slug: true,
          logoUrl: true,
          isOwn: true,
          _count: {
            select: { products: { where: { isActive: true, AND: [activeBundleWindowWhere()] } } },
          },
        },
        take: 3,
      }),
    ]);

    return NextResponse.json({ products, brands });
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "Failed to perform search" }, { status: 500 });
  }
}
