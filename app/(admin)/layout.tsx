import { cookies } from "next/headers";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { FONT_VARIABLES } from "@/lib/fonts";
import { getDirection, isAppLocale, type AppLocale } from "@/i18n/routing";

// Only the admin area (login + dashboard) uses NextAuth client features.
// Keeping the SessionProvider here means storefront visitors don't make an
// extra /api/auth/session request on every page.
export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  const adminCookie = cookies().get("ADMIN_LOCALE")?.value;
  const locale: AppLocale = isAppLocale(adminCookie) ? adminCookie : "en";

  return (
    <html lang={locale} dir={getDirection(locale)} className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <SmoothScrollProvider>
          <AuthProvider>{children}</AuthProvider>
          <ToastProvider />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
