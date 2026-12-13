import type { Metadata } from "next";
import CheckoutClient from "./CheckoutClient";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const ar = params.locale === "ar";
  const path = "/checkout";
  const title = ar ? "إتمام الطلب | POTION" : "Checkout | POTION";
  const description = ar ? "أدخل بيانات التوصيل لتأكيد طلبك والدفع عند الاستلام." : "Enter your delivery details to place your cash on delivery order.";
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
