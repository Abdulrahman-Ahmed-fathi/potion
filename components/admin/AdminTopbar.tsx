"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bell, LogOut } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { cn } from "@/lib/utils";
import type { AppLocale } from "@/i18n/routing";
import { getAdminTranslator } from "@/lib/admin-i18n";
import toast from "react-hot-toast";

interface AdminTopbarProps {
  title?: string;
  storeName?: string;
  email?: string | null;
  locale: AppLocale;
}

function getSectionName(pathname: string): string {
  if (pathname === "/admin") return "Dashboard";
  if (pathname.startsWith("/admin/orders")) return "Orders";
  if (pathname.startsWith("/admin/products")) return "Products";
  if (pathname.startsWith("/admin/brands")) return "Brands";
  if (pathname.startsWith("/admin/categories")) return "Categories";
  if (pathname.startsWith("/admin/shipping")) return "Shipping";
  if (pathname.startsWith("/admin/messages")) return "Messages";
  if (pathname.startsWith("/admin/settings")) return "Settings";
  return "Overview";
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  firstName: string;
  lastName: string;
  total: number;
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";
}

export function AdminTopbar({ title, storeName = "POTION", email, locale }: AdminTopbarProps) {
  const t = getAdminTranslator(locale);
  const pathname = usePathname();
  const [showNotifications, setShowNotifications] = useState(false);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const displayTitle = title || getSectionName(pathname);
  const localizedTitle = pathname === "/admin" ? t("admin.dashboard.title") :
    pathname.startsWith("/admin/orders") ? t("admin.nav.orders") :
    pathname.startsWith("/admin/products") ? t("admin.nav.products") :
    pathname.startsWith("/admin/brands") ? t("admin.nav.brands") :
    pathname.startsWith("/admin/categories") ? t("admin.nav.categories") :
    pathname.startsWith("/admin/shipping") ? t("admin.nav.shipping") :
    pathname.startsWith("/admin/messages") ? t("admin.nav.messages") :
    pathname.startsWith("/admin/settings") ? t("admin.nav.settings") :
    pathname.startsWith("/admin/users") ? t("admin.nav.users") :
    pathname.startsWith("/admin/activity") ? t("admin.nav.activity") :
    pathname.startsWith("/admin/profile") ? t("admin.nav.profile") : displayTitle;

  const changeLocale = async () => {
    const nextLocale = locale === "ar" ? "en" : "ar";
    try {
      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "locale", locale: nextLocale }),
      });
      if (!response.ok) throw new Error("locale update failed");
      window.location.reload();
    } catch {
      toast.error(t("admin.topbar.languageError"));
    }
  };

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((d) => {
        setRecentOrders(d.recentOrders || []);
        setPendingCount(d.pendingOrders || 0);
      })
      .catch(() => {});
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/90 backdrop-blur-md px-6 py-3.5 shadow-xs">
      <div>
        <div className="flex items-center gap-1.5 text-xs text-muted mb-0.5">
          <span className="font-semibold text-primary">{storeName}</span>
          <span className="text-line">•</span>
          <span>{t("admin.topbar.portal")}</span>
        </div>
        <h1 className="font-sans text-xl font-bold tracking-tight text-ink md:text-2xl">{localizedTitle}</h1>
        {pendingCount > 0 && (
          <p className="text-xs font-semibold text-primary mt-0.5">
            {t("admin.topbar.pendingNotice", { count: pendingCount })}
          </p>
        )}
      </div>
      <div className="flex items-center gap-4">
        <button type="button" onClick={changeLocale} className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-primary hover:bg-blush/30" aria-label={locale === "ar" ? t("admin.topbar.switchEnglish") : t("admin.topbar.switchArabic")}>
          {t(locale === "ar" ? "common.languageEnglish" : "common.languageArabic")}
        </button>
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className={cn(
              "relative rounded-xl p-2.5 transition-colors border border-line hover:bg-blush/30",
              showNotifications && "bg-blush/40 border-primary/30"
            )}
            aria-label={t("admin.topbar.notifications")}
          >
            <Bell className="h-5 w-5 text-ink/70" />
            {pendingCount > 0 && (
              <span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
            )}
          </button>
          {showNotifications && (
            <>
              {/* Overlay back-click handler */}
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
              <div className="absolute end-0 top-full z-50 mt-2.5 w-80 rounded-2xl border border-line bg-surface p-2 shadow-luxury">
                <div className="border-b border-line/60 px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
                  {t("admin.topbar.recentOrders")}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {recentOrders.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted">{t("admin.topbar.noRecentOrders")}</p>
                  ) : (
                    recentOrders.map((order) => (
                      <Link
                        key={order.id}
                        href={`/admin/orders/${order.id}`}
                        className="flex items-center justify-between rounded-xl px-4 py-3 text-sm transition-all duration-200 hover:bg-blush/30"
                        onClick={() => setShowNotifications(false)}
                      >
                        <div>
                          <p className="font-semibold text-primary">{order.orderNumber}</p>
                          <p className="text-xs text-muted mt-0.5">
                            {order.firstName} {order.lastName}
                          </p>
                        </div>
                        <div className="text-end">
                          <p className="font-medium text-ink">{formatPrice(order.total)}</p>
                          <div className="mt-1">
                            <OrderStatusBadge status={order.status} />
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Info & Logout */}
        {email && (
          <span className="hidden text-sm font-medium text-muted sm:inline bg-blush/40 px-3 py-1.5 rounded-xl border border-line">
            {email}
          </span>
        )}
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="rounded-xl p-2.5 transition-colors border border-line hover:bg-blush/30 text-ink/70 hover:text-primary"
          aria-label={t("admin.ui.logoutAria")}
        >
          <LogOut className="h-5 w-5 rtl:-scale-x-100" />
        </button>
      </div>
    </header>
  );
}
