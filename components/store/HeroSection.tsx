"use client";

import Link from "next/link";
import { SafeImage } from "@/components/store/SafeImage";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";
import type { SiteSettings } from "@prisma/client";
import { BRAND_NAME } from "@/lib/brand";

interface HeroSectionProps {
  settings: SiteSettings;
}

export function HeroSection({ settings }: HeroSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const hasImage = !!settings.heroImageUrl;
  const primaryText = settings.heroPrimaryCtaText || "Shop Products";
  const primaryLink = settings.heroPrimaryCtaLink || "/products";
  const secondaryText = settings.heroSecondaryCtaText || "View Bundles";
  const secondaryLink = settings.heroSecondaryCtaLink || "/bundles";
  const storeName = settings.storeName || BRAND_NAME;

  return (
    <section className="relative isolate overflow-hidden bg-blush pt-28 pb-16 lg:pt-36 lg:pb-24">
      {/* Background Decoration */}
      <div className="pointer-events-none absolute -left-40 top-10 h-[450px] w-[450px] rounded-full bg-primary/10 blur-[140px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-[500px] w-[500px] rounded-full bg-primary/10 blur-[150px]" />

      <div className="relative mx-auto max-w-container px-4 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">

          {/* Left Content */}
          <div className="relative z-10 max-w-2xl">
            {/* Eyebrow */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/60 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span>{storeName} Egyptian House &amp; Original Brands</span>
            </motion.div>

            {/* Main Heading */}
            <motion.h1
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="max-w-2xl font-sans text-5xl font-bold leading-[1.08] tracking-tight text-ink sm:text-6xl lg:text-7xl xl:text-[5.25rem]"
            >
              {settings.heroTitle ||
                "Luxury Perfumes, Care & Curated Bundles"}
            </motion.h1>

            {/* Description */}
            <motion.p
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-7 max-w-xl font-body text-base leading-8 text-muted sm:text-lg"
            >
              {settings.heroSubtitle ||
                "Discover handcrafted Egyptian beauty and authentic international fragrances from world-class houses, packaged into exceptional value sets. Delivered to your doorstep with Cash on Delivery."}
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Button
                size="lg"
                className="group h-auto rounded-xl bg-primary px-7 py-6 text-sm font-bold uppercase tracking-wider text-white shadow-luxury transition-all duration-300 hover:-translate-y-1 hover:bg-primary-hover hover:shadow-xl"
                asChild
              >
                <Link href={primaryLink}>
                  <span>{primaryText}</span>
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="h-auto rounded-xl border-primary/25 bg-white/60 px-7 py-6 text-sm font-bold uppercase tracking-wider text-ink backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-white"
                asChild
              >
                <Link href={secondaryLink}>
                  <span>{secondaryText}</span>
                </Link>
              </Button>
            </motion.div>
          </div>

          {/* Right Image Composition */}
          <motion.div
            initial={shouldReduceMotion ? {} : { opacity: 0, scale: 0.95, x: 20 }}
            animate={shouldReduceMotion ? {} : { opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative mx-auto w-full max-w-[540px] lg:ml-auto"
          >
            {/* Decorative Background Shape */}
            <div className="absolute -right-5 -top-5 h-32 w-32 rounded-full border border-primary/20 lg:-right-8 lg:-top-8 lg:h-44 lg:w-44" />
            <div className="absolute -bottom-7 -left-7 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />

            {/* Image Frame */}
            <div className="relative z-10 overflow-hidden rounded-[2rem] border-[8px] border-white/70 bg-white shadow-[0_30px_80px_-25px_rgba(60,35,45,0.3)]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.45rem]">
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
                    <div className="space-y-4">
                      <Sparkles className="mx-auto h-10 w-10 text-primary" />
                      <p className="font-sans text-4xl font-bold text-ink">
                        {storeName}
                      </p>
                      <p className="text-xs uppercase tracking-[0.2em] text-muted">
                        Authentic Fragrances &amp; Egyptian Care
                      </p>
                    </div>
                  </div>
                )}

                {/* Image Overlay */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-white/10" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}