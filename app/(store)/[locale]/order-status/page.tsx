import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import OrderStatusClient from "./OrderStatusClient";
import type { Metadata } from "next";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import { absoluteUrl } from "@/lib/site-url";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const path = "/order-status";
  const title = t("orderStatusTitle");
  const description = t("orderStatusDescription");
  return { title, description, alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) }, openGraph: { title, description, locale: openGraphLocale(params.locale) } };
}

export default async function OrderStatusPage({ params }: { params: { locale: string } }) {
  const t = await getTranslations({ locale: params.locale, namespace: "store.copy" });
  return (
    <Suspense fallback={<div className="py-24 text-center">{t("loading")}</div>}>
      <OrderStatusClient />
    </Suspense>
  );
}
