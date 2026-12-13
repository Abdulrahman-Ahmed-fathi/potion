import { cookies } from "next/headers";
import { requireRolePage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { ActivityClient } from "@/components/admin/activity/ActivityClient";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const currentUser = await requireRolePage("OWNER");
  const cookieLocale = cookies().get("ADMIN_LOCALE")?.value;
  const uiLocale: AppLocale = isAppLocale(currentUser.locale)
    ? currentUser.locale
    : isAppLocale(cookieLocale) ? cookieLocale : "en";

  const [items, total] = await Promise.all([
    prisma.adminActivity.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.adminActivity.count(),
  ]);

  return (
    <ActivityClient
      initialData={{
        items: items.map((i) => ({ ...i, createdAt: i.createdAt.toISOString() })),
        total,
        page: 1,
        pageSize: 25,
        totalPages: Math.max(1, Math.ceil(total / 25)),
      }}
      uiLocale={uiLocale}
    />
  );
}
