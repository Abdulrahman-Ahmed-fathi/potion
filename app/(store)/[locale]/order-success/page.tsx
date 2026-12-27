import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSiteSettingsCached } from "@/lib/site-settings";
import OrderSuccessClient from "./OrderSuccessClient";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const path = "/order-success";
  const title = t("orderSuccessTitle");
  const description = t("orderSuccessDescription");
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) },
    openGraph: { title, description, locale: openGraphLocale(params.locale) },
    robots: { index: false, follow: false },
  };
}

export default async function OrderSuccessPage({ params }: { params: { locale: string } }) {
  // The store's WhatsApp number lives in Settings (single source of truth).
  let whatsapp = "";
  try {
    whatsapp = (await getSiteSettingsCached()).whatsapp ?? "";
  } catch {
    // Settings unavailable: the page still works, just without the WhatsApp link.
  }

  const tOrderSuccess = await getTranslations({ locale: params.locale, namespace: "store.orderSuccess" });

  return (
    <Suspense fallback={<div className="py-24 text-center">{tOrderSuccess("loadingDetails")}</div>}>
      <OrderSuccessClient whatsapp={whatsapp} />
    </Suspense>
  );
}
