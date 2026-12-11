import { cookies } from "next/headers";
import { requireAdminPage } from "@/lib/admin-auth";
import { getCachedAdminBadges } from "@/lib/admin-badges";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { getSiteSettings } from "@/lib/data";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import { AdminLocaleProvider } from "@/components/admin/AdminLocaleProvider";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminUser = await requireAdminPage({ allowMustChangePassword: true });
  const cookieLocale = cookies().get("ADMIN_LOCALE")?.value;
  const uiLocale: AppLocale = isAppLocale(adminUser.locale)
    ? adminUser.locale
    : isAppLocale(cookieLocale)
      ? cookieLocale
      : "en";
  const [{ pendingCount, unreadMessages }, settings] = await Promise.all([
    getCachedAdminBadges(),
    getSiteSettings(),
  ]);

  return (
    <AdminLocaleProvider locale={uiLocale}>
    <div lang={uiLocale} dir={uiLocale === "ar" ? "rtl" : "ltr"} className="flex h-screen overflow-hidden bg-canvas" data-lenis-prevent>
      <AdminSidebar
        role={adminUser.role}
        uiLocale={uiLocale}
        pendingCount={pendingCount}
        unreadMessages={unreadMessages}
        logoUrl={settings.logoUrl}
        logoLightUrl={settings.logoLightUrl}
        logoWidth={settings.logoWidth}
        logoHeight={settings.logoHeight}
        storeName={settings.storeName || undefined}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden pb-16 md:pb-0">
        <AdminTopbar email={adminUser.email} storeName={settings.storeName || undefined} locale={uiLocale} />
        <main className="flex-1 overflow-y-auto overscroll-contain p-6" data-lenis-prevent>
          {children}
        </main>
      </div>
    </div>
    </AdminLocaleProvider>
  );
}
