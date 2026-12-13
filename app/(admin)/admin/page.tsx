import { requireAdminPage } from "@/lib/admin-auth";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import {
  DashboardContent,
  DashboardSkeleton,
} from "@/components/admin/dashboard/DashboardContent";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAdminPage();
  const cookieLocale = cookies().get("ADMIN_LOCALE")?.value;
  const locale: AppLocale = isAppLocale(user.locale) ? user.locale : isAppLocale(cookieLocale) ? cookieLocale : "en";
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent locale={locale} />
    </Suspense>
  );
}
