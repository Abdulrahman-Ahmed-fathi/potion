import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { BrandsClient } from "@/components/admin/brands/BrandsClient";

export const dynamic = "force-dynamic";

export default async function AdminBrandsPage() {
  const brands = await withDbRetry(() =>
    prisma.brand.findMany({
      include: {
        _count: { select: { products: true } },
      },
      orderBy: { sortOrder: "asc" },
    })
  );

  return <BrandsClient initialBrands={brands} />;
}
