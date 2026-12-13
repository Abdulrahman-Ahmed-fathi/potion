import { cookies } from "next/headers";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { AppDirectionProvider } from "@/components/providers/DirectionProvider";
import { FONT_VARIABLES } from "@/lib/fonts";
import { getDirection, isAppLocale, type AppLocale } from "@/i18n/routing";
import { auth } from "@/lib/auth";
import { verifySessionAgainstDb } from "@/lib/admin-auth";

// Only the admin area (login + dashboard) uses NextAuth client features.
// Keeping the SessionProvider here means storefront visitors don't make an
// extra /api/auth/session request on every page.
export default async function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  const adminCookie = cookies().get("ADMIN_LOCALE")?.value;
  const sessionUser = await auth()
    .then((session) => verifySessionAgainstDb(session as { user?: { id?: string; tokenVersion?: number } } | null))
    .catch(() => null);
  const locale: AppLocale = isAppLocale(sessionUser?.locale)
    ? sessionUser.locale
    : isAppLocale(adminCookie) ? adminCookie : "en";

  return (
    <html lang={locale} dir={getDirection(locale)} className={FONT_VARIABLES}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <AppDirectionProvider dir={getDirection(locale)}>
        <SmoothScrollProvider>
          <AuthProvider>{children}</AuthProvider>
          <ToastProvider dir={getDirection(locale)} />
        </SmoothScrollProvider>
        </AppDirectionProvider>
      </body>
    </html>
  );
}
