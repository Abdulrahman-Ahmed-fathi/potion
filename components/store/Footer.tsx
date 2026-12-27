import { getLocale, getTranslations } from "next-intl/server";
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
  const t = await getTranslations("store.footer");
  const tPolicy = await getTranslations("store.policies");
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
            <span className="font-medium">{t("codBanner")}</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blush" />
            <span className="font-medium">{t("authenticBanner")}</span>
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
              {(ar ? settings.taglineAr : settings.tagline)?.trim() || t("defaultTagline")}
            </p>

            <div className="pt-2 text-xs text-blush font-medium flex items-center gap-1.5">
              <span>{t("madeInEgypt")}</span>
              <span>•</span>
              <span>{t("deliveredNationwide")}</span>
            </div>
          </div>

          {/* Shop by Type */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {t("shopProducts")}
            </h4>
            <ul className="space-y-2.5 text-xs text-white/80">
              <li>
                <Link href="/products?type=PERFUME" className="hover:text-blush transition-colors">
                  {t("perfumes")}
                </Link>
              </li>
              <li>
                <Link href="/products?type=SKINCARE" className="hover:text-blush transition-colors">
                  {t("skincare")}
                </Link>
              </li>
              <li>
                <Link href="/products?type=HAIRCARE" className="hover:text-blush transition-colors">
                  {t("haircare")}
                </Link>
              </li>
              <li>
                <Link href="/products?type=BODYCARE" className="hover:text-blush transition-colors">
                  {t("bodyCare")}
                </Link>
              </li>
              <li>
                <Link href="/bundles" className="hover:text-blush transition-colors font-medium text-blush">
                  {t("valueBundles")}
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-blush transition-colors">
                  {t("allProducts")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Brands */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {t("brands")}
            </h4>
            <ul className="space-y-2.5 text-xs text-white/80">
              <li>
                <Link href="/brands/potion" className="hover:text-blush transition-colors font-medium">
                  {t("houseLine")}
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-blush transition-colors">
                  {t("partnerBrandsDirectory")}
                </Link>
              </li>
              <li>
                <Link href="/order-status" className="hover:text-blush transition-colors">
                  {t("trackYourOrder")}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-blush transition-colors">
                  {t("ourStory")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-semibold tracking-[0.14em] text-blush">
              {t("customerCare")}
            </h4>
            <ul className="space-y-2 text-xs text-white/80">
              {settings.phone && <li>{t("phoneLabel")} <bdi dir="ltr">{settings.phone}</bdi></li>}
              {settings.email && <li>{t("emailLabel")} <bdi dir="ltr">{settings.email}</bdi></li>}
              {address && <li>{t("locationLabel")} {address}</li>}
            </ul>

            {publishedPolicySlugs.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs text-white/75">
                {POLICY_FOOTER_LINKS.filter((p) => publishedPolicySlugs.includes(p.slug)).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/policies/${p.slug}`} className="hover:text-blush transition-colors">
                      {tPolicy(p.slug)}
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
                  {t("whatsappSupport")}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom copyright & payment note */}
        <div className="mt-12 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p><bdi dir="ltr">© {new Date().getFullYear()} {BRAND_NAME}.</bdi> {t("allRightsReserved")}</p>
          <LanguageSwitcher variant="footer" />
          <p className="flex items-center gap-1.5 text-blush/80">
            <span>{t("craftedWith")}</span>
            <Heart className="h-3 w-3 text-primary fill-primary" />
            <span>{t("inEgypt")}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
