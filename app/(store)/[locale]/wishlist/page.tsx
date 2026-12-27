import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import WishlistClient from "./WishlistClient";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const t = await getTranslations({ locale: params.locale, namespace: "store.meta" });
  const path = "/wishlist";
  const title = t("wishlistTitle");
  return { title, alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) }, openGraph: { title, locale: openGraphLocale(params.locale) }, robots: { index: false, follow: false } };
}

export default function WishlistPage() {
  return <WishlistClient />;
}
