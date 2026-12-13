import type { Metadata } from "next";
import WishlistClient from "./WishlistClient";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const path = "/wishlist";
  const title = ar ? "المفضلة" : "Wishlist";
  return { title, alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) }, openGraph: { title, locale: openGraphLocale(params.locale) }, robots: { index: false, follow: false } };
}

export default function WishlistPage() {
  return <WishlistClient />;
}
