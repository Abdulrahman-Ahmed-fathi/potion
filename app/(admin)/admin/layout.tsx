import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { getSiteSettings } from "@/lib/data";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  const [pendingCount, unreadMessages, settings] = await withDbRetry(() =>
    Promise.all([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
      getSiteSettings(),
    ])
  );

  return (
    <div className="flex h-screen overflow-hidden bg-canvas" data-lenis-prevent>
      <AdminSidebar
        pendingCount={pendingCount}
        unreadMessages={unreadMessages}
        logoUrl={settings.logoUrl}
        logoLightUrl={settings.logoLightUrl}
        logoWidth={settings.logoWidth}
        logoHeight={settings.logoHeight}
        storeName={settings.storeName || undefined}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden pb-16 md:pb-0">
        <AdminTopbar email={session?.user?.email} storeName={settings.storeName || undefined} />
        <main className="flex-1 overflow-y-auto overscroll-contain p-6" data-lenis-prevent>
          {children}
        </main>
      </div>
    </div>
  );
}
