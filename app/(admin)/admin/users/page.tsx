import { cookies } from "next/headers";
import { requireRolePage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { UsersClient } from "@/components/admin/users/UsersClient";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const currentUser = await requireRolePage("OWNER");
  const cookieLocale = cookies().get("ADMIN_LOCALE")?.value;
  const uiLocale: AppLocale = isAppLocale(currentUser.locale)
    ? currentUser.locale
    : isAppLocale(cookieLocale) ? cookieLocale : "en";

  const users = await prisma.adminUser.findMany({
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
      lastLoginAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <UsersClient
      currentUserId={currentUser.id}
      initialUsers={users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      }))}
      uiLocale={uiLocale}
    />
  );
}
