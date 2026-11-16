"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Bell, LogOut } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { cn } from "@/lib/utils";

interface AdminTopbarProps {
  title?: string;
  storeName?: string;
  email?: string | null;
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

export function AdminTopbar({ title, storeName = "POTION", email }: AdminTopbarProps) {
  const pathname = usePathname();
  const [showNotifications, setShowNotifications] = useState(false);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  const displayTitle = title || getSectionName(pathname);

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
          <span>Admin Portal</span>
        </div>
        <h1 className="font-sans text-xl font-bold tracking-tight text-ink md:text-2xl">{displayTitle}</h1>
        {pendingCount > 0 && (
          <p className="text-xs font-semibold text-primary mt-0.5">
            {pendingCount} pending order{pendingCount !== 1 ? "s" : ""} requiring action
          </p>
        )}
      </div>
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications(!showNotifications)}
            className={cn(
              "relative rounded-xl p-2.5 transition-colors border border-line hover:bg-blush/30",
              showNotifications && "bg-blush/40 border-primary/30"
            )}
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5 text-ink/70" />
            {pendingCount > 0 && (
              <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
            )}
          </button>
          {showNotifications && (
            <>
              {/* Overlay back-click handler */}
              <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
              <div className="absolute right-0 top-full z-50 mt-2.5 w-80 rounded-2xl border border-line bg-surface p-2 shadow-luxury">
                <div className="border-b border-line/60 px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
                  Recent Orders
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {recentOrders.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted">No recent orders</p>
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
                        <div className="text-right">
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
          aria-label="Logout"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
