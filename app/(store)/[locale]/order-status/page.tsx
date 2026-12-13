import { Suspense } from "react";
import OrderStatusClient from "./OrderStatusClient";
import type { Metadata } from "next";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";
import { absoluteUrl } from "@/lib/site-url";
import { storeCopy } from "@/lib/store-copy";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const path = "/order-status";
  const title = ar ? "تتبع الطلب" : "Order Status";
  const description = ar ? "تابع حالة طلبك ومعلومات الشحن." : "Track your order status and shipping details.";
  return { title, description, alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) }, openGraph: { title, description, locale: openGraphLocale(params.locale) } };
}

export default function OrderStatusPage({ params }: { params: { locale: string } }) {
  return (
    <Suspense fallback={<div className="py-24 text-center">{storeCopy(params.locale, "loading")}</div>}>
      <OrderStatusClient />
    </Suspense>
  );
}
