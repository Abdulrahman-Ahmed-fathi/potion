import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
  const [pendingCount, unreadMessages, settings] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.contactMessage.count({ where: { isRead: false } }),
    getSiteSettings(),
  ]);

  return (
    <div className="flex min-h-screen bg-canvas">
      <AdminSidebar
        pendingCount={pendingCount}
        unreadMessages={unreadMessages}
        logoUrl={settings.logoUrl}
        logoLightUrl={settings.logoLightUrl}
        logoWidth={settings.logoWidth}
        logoHeight={settings.logoHeight}
        storeName={settings.storeName || undefined}
      />
      <div className="flex flex-1 flex-col pb-16 md:ml-16 md:pb-0 lg:ml-0">
        <AdminTopbar title="Admin" email={session?.user?.email} />
        <div className="flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}
