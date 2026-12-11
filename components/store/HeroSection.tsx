
"use client";

import { Link } from "@/i18n/routing";
import { SafeImage } from "@/components/store/SafeImage";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";
import type { SiteSettings } from "@prisma/client";
import { BRAND_NAME } from "@/lib/brand";
import { localized } from "@/lib/i18n-content";

interface HeroSectionProps {
  settings: SiteSettings;
}

export function HeroSection({ settings }: HeroSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const locale = useLocale();
  const ar = locale === "ar";

  const hasImage = !!settings.heroImageUrl;

  const primaryText = (ar ? settings.heroPrimaryCtaTextAr : settings.heroPrimaryCtaText)?.trim() || (ar ? "تسوق المنتجات" : "Shop Products");
  const primaryLink = settings.heroPrimaryCtaLink || "/products";

  const secondaryText = (ar ? settings.heroSecondaryCtaTextAr : settings.heroSecondaryCtaText)?.trim() || (ar ? "اكتشف الباقات" : "View Bundles");
  const secondaryLink = settings.heroSecondaryCtaLink || "/bundles";

  const storeName = localized(settings, "storeName", locale) || BRAND_NAME;
  const heroTitle = (ar ? settings.heroTitleAr : settings.heroTitle)?.trim() || (ar ? "عطور فاخرة وعناية وباقات مختارة" : "Luxury Perfumes, Care & Curated Bundles");
  const heroSubtitle = (ar ? settings.heroSubtitleAr : settings.heroSubtitle)?.trim() || "";
  const defaultSubtitle = ar
    ? "اكتشف منتجات الجمال المصرية المصنوعة بحرفية والعطور العالمية الأصلية من أرقى العلامات. مجموعات بقيمة استثنائية وتوصيل إلى باب منزلك مع الدفع عند الاستلام."
    : "Discover handcrafted Egyptian beauty and authentic international fragrances from world-class houses, packaged into exceptional value sets. Delivered to your doorstep with Cash on Delivery.";

  return (
    <section className="relative isolate overflow-hidden bg-canvas pt-28 pb-14 md:pt-32 md:pb-20 lg:pt-36 lg:pb-24">

      {/* ================================================== */}
      {/* BACKGROUND DECORATION */}
      {/* ================================================== */}

      <div className="pointer-events-none absolute -left-40 top-10 h-[400px] w-[400px] rounded-full bg-blush blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-primary/[0.06] blur-[150px]" />

      <div className="relative mx-auto max-w-container px-4 lg:px-8">

        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 xl:gap-20">

          {/* ================================================== */}
          {/* LEFT CONTENT */}
          {/* ================================================== */}

          <div className="relative z-10 max-w-2xl">

            {/* Eyebrow */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-primary/15 bg-white/70 px-4 py-2.5 shadow-sm backdrop-blur-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />

              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-burgundy sm:text-[11px]">
                {ar ? `${storeName} — عطور مصرية وعلامات عالمية أصلية` : `${storeName} Egyptian House & Original Brands`}
              </span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="max-w-2xl font-serif text-4xl font-semibold leading-[1.15] tracking-tight text-ink sm:text-5xl md:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]"
            >
              {heroTitle}
            </motion.h1>

            {/* Decorative Accent */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, scaleX: 0 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-7 flex origin-left items-center gap-3"
            >
              <span className="h-[2px] w-12 bg-burgundy" />

              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
                {ar ? "فن الجمال والعطور" : "The Art of Beauty & Fragrance"}
              </span>
            </motion.div>

            {/* Description */}
            <motion.p
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-7 max-w-xl font-body text-sm leading-8 text-muted sm:text-base sm:leading-9"
            >
              {heroSubtitle || defaultSubtitle}
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4"
            >
              <Button
                size="lg"
                className="group h-auto rounded-full bg-burgundy px-7 py-6 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-luxury transition-all duration-300 hover:-translate-y-1 hover:bg-primary hover:shadow-xl sm:px-8 sm:text-xs"
                asChild
              >
                <Link href={primaryLink}>
                  <span>{primaryText}</span>

                  <ArrowRight className="ms-2 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="group h-auto rounded-full border border-primary/20 bg-white/60 px-7 py-6 text-[11px] font-bold uppercase tracking-[0.12em] text-ink backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:bg-white sm:px-8 sm:text-xs"
                asChild
              >
                <Link href={secondaryLink}>
                  <span>{secondaryText}</span>
                </Link>
              </Button>
            </motion.div>

          </div>

          {/* ================================================== */}
          {/* RIGHT IMAGE COMPOSITION */}
          {/* ================================================== */}

          <motion.div
            initial={
              shouldReduceMotion
                ? {}
                : { opacity: 0, scale: 0.96, x: 20 }
            }
            animate={
              shouldReduceMotion
                ? {}
                : { opacity: 1, scale: 1, x: 0 }
            }
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative mx-auto w-full max-w-[540px] lg:ms-auto"
          >

            {/* Decorative Rings */}
            <div className="pointer-events-none absolute -right-5 -top-5 h-28 w-28 rounded-full border border-primary/20 sm:-right-7 sm:-top-7 sm:h-36 sm:w-36 lg:-right-9 lg:-top-9 lg:h-44 lg:w-44" />

            <div className="pointer-events-none absolute -bottom-8 -left-8 h-44 w-44 rounded-full bg-blush blur-3xl" />

            <div className="pointer-events-none absolute -bottom-5 -left-5 h-24 w-24 rounded-full border border-primary/15 sm:-bottom-7 sm:-left-7 sm:h-32 sm:w-32" />

            {/* Image Frame */}
            <div className="relative z-10 rounded-[2rem] border-[6px] border-white/80 bg-white p-1.5 shadow-[0_30px_80px_-25px_rgba(60,35,45,0.25)] sm:rounded-[2.5rem] sm:border-[8px]">

              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-blush sm:rounded-[1.8rem]">

                {hasImage ? (
                  <SafeImage
                    src={settings.heroImageUrl}
                    alt={settings.heroTitle || `${storeName} Collection`}
                    fill
                    className="object-cover transition-transform duration-700 hover:scale-105"
                    priority
                    fetchPriority="high"
                    sizes="(max-width: 1024px) 100vw, 45vw"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blush via-blush/70 to-primary/10 p-8 text-center">

                    <div className="space-y-5">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-primary/15 bg-white/50">
                        <Sparkles className="h-7 w-7 text-burgundy" />
                      </div>

                      <div>
                        <p className="font-serif text-4xl font-semibold text-ink sm:text-5xl">
                          {storeName}
                        </p>

                        <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                          {ar ? "عطور أصلية وعناية مصرية" : "Authentic Fragrances & Egyptian Care"}
                        </p>
                      </div>
                    </div>

                  </div>
                )}

                {/* Image Overlay */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/[0.12] via-transparent to-white/[0.08]" />

              </div>
            </div>

            {/* Bottom Decorative Label */}
            <div className="relative z-10 mt-5 flex items-center justify-center gap-3 text-[9px] font-bold uppercase tracking-[0.2em] text-muted sm:text-[10px]">
              <span className="h-px w-8 bg-primary/40" />
              <span>{ar ? "جمال صُنع بعناية" : "Beauty, Crafted with Purpose"}</span>
              <span className="h-px w-8 bg-primary/40" />
            </div>

          </motion.div>

        </div>
      </div>
    </section>
  );
}
