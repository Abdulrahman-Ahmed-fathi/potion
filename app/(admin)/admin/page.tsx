import { Suspense } from "react";
import {
  DashboardContent,
  DashboardSkeleton,
} from "@/components/admin/dashboard/DashboardContent";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
