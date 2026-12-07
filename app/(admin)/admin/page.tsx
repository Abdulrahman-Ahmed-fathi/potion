import { requireAdminPage } from "@/lib/admin-auth";
import { Suspense } from "react";
import {
  DashboardContent,
  DashboardSkeleton,
} from "@/components/admin/dashboard/DashboardContent";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdminPage();
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
