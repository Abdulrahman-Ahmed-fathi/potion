import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import CheckoutClient from "./CheckoutClient";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const path = "/checkout";
  const title = t("checkoutTitle");
  const description = t("checkoutDescription");
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) },
    openGraph: { title, description, locale: openGraphLocale(params.locale) },
    robots: { index: false, follow: false },
  };
}

export default function CheckoutPage() {
  return <CheckoutClient />;
}
