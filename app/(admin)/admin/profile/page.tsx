import { cookies } from "next/headers";
import { requireAdminPage } from "@/lib/admin-auth";
import { ProfileClient } from "@/components/admin/profile/ProfileClient";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const user = await requireAdminPage({ allowMustChangePassword: true });
  const cookieLocale = cookies().get("ADMIN_LOCALE")?.value;
  const uiLocale: AppLocale = isAppLocale(cookieLocale)
    ? cookieLocale
    : isAppLocale(user.locale)
      ? user.locale
      : "en";

  return (
    <ProfileClient
      initialUser={{
        id: user.id,
        email: user.email,
        role: user.role,
        locale: isAppLocale(user.locale) ? user.locale : "ar",
        mustChangePassword: user.mustChangePassword,
        lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
      }}
      uiLocale={uiLocale}
    />
  );
}
