import type { Metadata } from "next";
import CartClient from "./CartClient";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const path = "/cart";
  const title = ar ? "سلة التسوق | POTION" : "Shopping Cart | POTION";
  const description = ar ? "راجع منتجاتك المختارة وتابع إلى إتمام الطلب." : "Review your selected products and continue to checkout.";
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(ar ? path : `/en${path}`), languages: languageAlternates(path) },
    openGraph: { title, description, locale: openGraphLocale(params.locale) },
    robots: { index: false, follow: false },
  };
}

export default function CartPage() {
  return <CartClient />;
}
