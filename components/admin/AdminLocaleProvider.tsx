"use client";

import { createContext, useContext } from "react";
import { getAdminTranslator } from "@/lib/admin-i18n";
import type { AppLocale } from "@/i18n/routing";

const AdminLocaleContext = createContext<AppLocale>("en");

export function AdminLocaleProvider({ locale, children }: { locale: AppLocale; children: React.ReactNode }) {
  return <AdminLocaleContext.Provider value={locale}>{children}</AdminLocaleContext.Provider>;
}

export function useAdminLocale() {
  const locale = useContext(AdminLocaleContext);
  return { locale, t: getAdminTranslator(locale), isArabic: locale === "ar" };
}
