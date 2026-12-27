"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Tag,
  Sparkles,
  Truck,
  MessageSquare,
  Settings,
  Users,
  Activity,
  UserCircle,
  LogOut,
  MoreHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getAdminTranslator } from "@/lib/admin-i18n";
import type { AppLocale } from "@/i18n/routing";

interface NavItem {
  href: string;
  labelKey: string;
  icon: typeof LayoutDashboard;
  ownerOnly?: boolean;
}

const navItems: NavItem[] = [
  { href: "/admin", labelKey: "admin.nav.dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", labelKey: "admin.nav.orders", icon: ShoppingBag },
  { href: "/admin/products", labelKey: "admin.nav.products", icon: Package },
  { href: "/admin/brands", labelKey: "admin.nav.brands", icon: Sparkles },
  { href: "/admin/categories", labelKey: "admin.nav.categories", icon: Tag },
  { href: "/admin/shipping", labelKey: "admin.nav.shipping", icon: Truck, ownerOnly: true },
  { href: "/admin/messages", labelKey: "admin.nav.messages", icon: MessageSquare },
  { href: "/admin/settings", labelKey: "admin.nav.settings", icon: Settings, ownerOnly: true },
  { href: "/admin/users", labelKey: "admin.nav.users", icon: Users, ownerOnly: true },
  { href: "/admin/activity", labelKey: "admin.nav.activity", icon: Activity, ownerOnly: true },
  { href: "/admin/profile", labelKey: "admin.nav.profile", icon: UserCircle },
];

interface AdminSidebarProps {
  role?: "OWNER" | "STAFF";
  uiLocale?: AppLocale;
  pendingCount?: number;
  unreadMessages?: number;
  logoUrl?: string | null;
  logoLightUrl?: string | null;
  logoWidth?: number | null;
  logoHeight?: number | null;
  storeName?: string;
}

export function AdminSidebar({
  role = "OWNER",
  uiLocale = "en",
  pendingCount: initialPending = 0,
  unreadMessages: initialUnread = 0,
  logoUrl,
  logoLightUrl,
  logoWidth,
  logoHeight,
  storeName,
}: AdminSidebarProps) {
  const t = getAdminTranslator(uiLocale);
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(initialPending);
  const [unreadMessages, setUnreadMessages] = useState(initialUnread);
  const [moreOpen, setMoreOpen] = useState(false);

  const visibleItems = navItems.filter((item) => !item.ownerOnly || role === "OWNER");
  const mobileItems = visibleItems.filter((i) =>
    ["/admin/orders", "/admin/products", "/admin/messages"].includes(i.href)
  );
  const moreItems = visibleItems.filter(
    (i) => !["/admin/orders", "/admin/products", "/admin/messages"].includes(i.href)
  );

  useEffect(() => {
    setPendingCount(initialPending);
    setUnreadMessages(initialUnread);
  }, [initialPending, initialUnread]);

  // Close the "More" sheet automatically on navigation.
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  const isMoreActive = moreItems.some(
    (item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
  );

  const NavLink = ({ item }: { item: (typeof navItems)[0] }) => {
    const active =
      pathname === item.href ||
      (item.href !== "/admin" && pathname.startsWith(item.href));
    const Icon = item.icon;
    return (
      <Link
        href={item.href}
        aria-label={t(item.labelKey)}
        onMouseEnter={() => router.prefetch(item.href)}
        className={cn(
          "relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 mx-3 my-0.5",
          active
            ? "bg-blush/20 text-white shadow-luxury-sm"
            : "text-white/70 hover:bg-white/10 hover:text-white"
        )}
      >
        {active && (
          <span className="absolute start-0 top-1/4 h-1/2 w-1.5 rounded-e-full bg-primary" />
        )}
        <Icon className={cn("h-5 w-5 shrink-0 transition-transform duration-200", active ? "text-white" : "text-white/70")} />
        <span className="hidden lg:inline">{t(item.labelKey)}</span>
        {item.href === "/admin/orders" && pendingCount > 0 && (
          <span className="ms-auto rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white lg:inline">
            {pendingCount}
          </span>
        )}
        {item.href === "/admin/messages" && unreadMessages > 0 && (
          <span className="ms-auto rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white lg:inline">
            {unreadMessages}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      <aside className="hidden h-full overflow-y-auto w-16 flex-col bg-burgundy text-white md:flex lg:w-64 border-e border-white/10 shadow-luxury shrink-0 z-30">
        <div className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="hidden lg:block">
              <BrandLogo
                variant="sidebar"
                size="sidebar"
                logoUrl={logoUrl}
                logoLightUrl={logoLightUrl}
                logoWidth={logoWidth}
                logoHeight={logoHeight}
                storeName={storeName}
                asLink={false}
              />
            </div>
            <span className="lg:hidden font-sans font-bold text-xl text-white">P</span>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 py-6">
          {visibleItems.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          aria-label={t("admin.nav.logout")}
          className="mx-3 mb-6 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white/60 transition-all duration-200 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-5 w-5 text-white/60 rtl:-scale-x-100" />
          <span className="hidden lg:inline">{t("admin.nav.logout")}</span>
        </button>
      </aside>

      {/* "More" sheet — reveals Dashboard, Categories, Offers, Settings on mobile */}
      {moreOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setMoreOpen(false)}
          />
          <div
            className="fixed inset-x-0 bottom-[64px] z-50 rounded-t-2xl border-t border-white/15 bg-burgundy pb-[env(safe-area-inset-bottom)] shadow-luxury md:hidden"
            role="dialog"
            aria-label={t("admin.sidebar.moreSections")}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <span className="text-sm font-medium text-white/70 text-eyebrow">
                {t("admin.sidebar.more")}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label={t("admin.common.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-4">
              {moreItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/admin" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => router.prefetch(item.href)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition-colors",
                      active ? "bg-blush/20 text-white font-semibold" : "text-white/70 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {t(item.labelKey)}
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-burgundy pb-[env(safe-area-inset-bottom)] md:hidden shadow-luxury">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => router.prefetch(item.href)}
              className={cn(
                "relative flex flex-1 flex-col items-center py-3 text-xs transition-colors duration-200",
                active ? "text-white font-medium" : "text-white/60"
              )}
            >
              <Icon className="h-5 w-5 mb-1" />
              {t(item.labelKey)}
              {item.href === "/admin/orders" && pendingCount > 0 && (
                <span className="absolute end-1/4 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary font-bold text-white text-caption">
                  {pendingCount > 9 ? "9+" : pendingCount}
                </span>
              )}
              {item.href === "/admin/messages" && unreadMessages > 0 && (
                <span className="absolute end-1/4 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary font-bold text-white text-caption">
                  {unreadMessages > 9 ? "9+" : unreadMessages}
                </span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={cn(
            "relative flex flex-1 flex-col items-center py-3 text-xs transition-colors duration-200",
            isMoreActive || moreOpen ? "text-white font-medium" : "text-white/60"
          )}
        >
          <MoreHorizontal className="h-5 w-5 mb-1" />
          {t("admin.sidebar.more")}
        </button>
      </nav>
    </>
  );
}
