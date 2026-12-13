import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Banknote, ShieldCheck, Heart } from "lucide-react";
import type { SiteSettings } from "@prisma/client";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { BRAND_NAME } from "@/lib/brand";
import { localized } from "@/lib/i18n-content";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/store/LanguageSwitcher";

interface FooterProps {
  settings: SiteSettings;
  publishedPolicySlugs?: string[];
}

const POLICY_FOOTER_LINKS = [
  { slug: "shipping", label: "Shipping Policy" },
  { slug: "returns", label: "Returns & Exchanges" },
  { slug: "privacy", label: "Privacy Policy" },
  { slug: "terms", label: "Terms & Conditions" },
] as const;

export async function Footer({ settings, publishedPolicySlugs = [] }: FooterProps) {
  const locale = await getLocale();
  const ar = locale === "ar";
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp);
  const storeName = localized(settings, "storeName", locale) || BRAND_NAME;
  const address = localized(settings, "address", locale);

  return (
    <footer className="bg-burgundy text-white overflow-hidden border-t border-line/20">
      {/* Top Value Strip */}
      <div className="border-b border-white/10 bg-[#4D1120] py-3.5 px-4 lg:px-8">
        <div className="mx-auto max-w-container flex flex-wrap items-center justify-between gap-4 text-xs text-blush">
          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-blush" />
            <span className="font-medium">{ar ? "الدفع عند الاستلام في جميع محافظات مصر" : "Cash on delivery only across all Egyptian governorates"}</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blush" />
            <span className="font-medium">{ar ? "عطور أصلية 100% وحرفية متقنة" : "100% Genuine Partner Fragrances & Artisanal Craftsmanship"}</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-container px-4 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo
              variant="footer"
              logoUrl={settings.logoUrl}
              logoLightUrl={settings.logoLightUrl}
              logoWidth={settings.logoWidth}
              logoHeight={settings.logoHeight}
              storeName={storeName}
              size="footer"
            />

            <p className="text-xs text-white/75 leading-relaxed max-w-sm">
              {(ar ? settings.taglineAr : settings.tagline)?.trim() || (ar ? "عطور أصلية من علامات عالمية إلى جانب عطور ومنتجات عناية مصرية مصنوعة بحرفية من POTION." : "Original fragrances from acclaimed international partner houses alongside handcrafted Egyptian perfumes, skincare, and hair care by POTION.")}
            </p>

            <div className="pt-2 text-xs text-blush font-medium flex items-center gap-1.5">
              <span>{ar ? "صُنع بفخر في مصر" : "Made with pride in Egypt"}</span>
              <span>•</span>
              <span>{ar ? "توصيل إلى جميع المحافظات" : "Delivered nationwide"}</span>
            </div>
          </div>

          {/* Shop by Type */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {ar ? "تسوق المنتجات" : "Shop Products"}
            </h4>
            <ul className="space-y-2.5 text-xs text-white/80">
              <li>
                <Link href="/products?type=PERFUME" className="hover:text-blush transition-colors">
                  {ar ? "العطور" : "Perfumes"}
                </Link>
              </li>
              <li>
                <Link href="/products?type=SKINCARE" className="hover:text-blush transition-colors">
                  {ar ? "العناية بالبشرة" : "Skincare"}
                </Link>
              </li>
              <li>
                <Link href="/products?type=HAIRCARE" className="hover:text-blush transition-colors">
                  {ar ? "العناية بالشعر" : "Haircare"}
                </Link>
              </li>
              <li>
                <Link href="/products?type=BODYCARE" className="hover:text-blush transition-colors">
                  {ar ? "العناية بالجسم" : "Body Care"}
                </Link>
              </li>
              <li>
                <Link href="/bundles" className="hover:text-blush transition-colors font-medium text-blush">
                  {ar ? "باقات مميزة" : "Value Bundles"}
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-blush transition-colors">
                  {ar ? "كل المنتجات" : "All Products"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Brands */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {ar ? "العلامات التجارية" : "Brands"}
            </h4>
            <ul className="space-y-2.5 text-xs text-white/80">
              <li>
                <Link href="/brands/potion" className="hover:text-blush transition-colors font-medium">
                  {ar ? "مجموعة POTION" : "POTION House Line"}
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-blush transition-colors">
                  {ar ? "دليل العلامات الشريكة" : "Partner Brands Directory"}
                </Link>
              </li>
              <li>
                <Link href="/order-status" className="hover:text-blush transition-colors">
                  {ar ? "تتبع طلبك" : "Track Your Order"}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-blush transition-colors">
                  {ar ? "قصتنا وحرفيتنا" : "Our Story & Craft"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {ar ? "خدمة العملاء" : "Customer Care"}
            </h4>
            <ul className="space-y-2 text-xs text-white/80">
              {settings.phone && <li>{ar ? "الهاتف:" : "Phone:"} <bdi dir="ltr">{settings.phone}</bdi></li>}
              {settings.email && <li>{ar ? "البريد:" : "Email:"} <bdi dir="ltr">{settings.email}</bdi></li>}
              {address && <li>{ar ? "العنوان:" : "Location:"} {address}</li>}
            </ul>

            {publishedPolicySlugs.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs text-white/75">
                {POLICY_FOOTER_LINKS.filter((p) => publishedPolicySlugs.includes(p.slug)).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/policies/${p.slug}`} className="hover:text-blush transition-colors">
                      {ar ? ({ shipping: "سياسة الشحن", returns: "الاسترجاع والاستبدال", privacy: "سياسة الخصوصية", terms: "الشروط والأحكام" } as const)[p.slug] : p.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              {settings.instagram && (
                <a
                  href={settings.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blush hover:underline"
                >
                  Instagram
                </a>
              )}
              {settings.facebook && (
                <a
                  href={settings.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blush hover:underline"
                >
                  Facebook
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blush hover:underline font-medium"
                >
                  {ar ? "دعم واتساب" : "WhatsApp Support"}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom copyright & payment note */}
        <div className="mt-12 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p><bdi dir="ltr">© {new Date().getFullYear()} {BRAND_NAME}.</bdi> {ar ? "جميع الحقوق محفوظة." : "All rights reserved."}</p>
          <LanguageSwitcher variant="footer" />
          <p className="flex items-center gap-1.5 text-blush/80">
            <span>{ar ? "صُنع بـ" : "Crafted with"}</span>
            <Heart className="h-3 w-3 text-primary fill-primary" />
            <span>{ar ? "في مصر" : "in Egypt"}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
