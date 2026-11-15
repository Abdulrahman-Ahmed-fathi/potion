"use client";

import Link from "next/link";
import { SafeImage } from "@/components/store/SafeImage";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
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
    <section className="relative overflow-hidden bg-blush pt-28 pb-16 lg:pt-36 lg:pb-24">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative mx-auto max-w-container px-4 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Text Content */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 15 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary uppercase tracking-wider"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>{storeName} Egyptian House &amp; Original Brands</span>
            </motion.div>

            <motion.h1
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="font-sans font-bold text-4xl sm:text-5xl md:text-6xl xl:text-7xl leading-[1.08] text-ink tracking-tight"
            >
              {settings.heroTitle || "Luxury Perfumes, Care & Curated Bundles"}
            </motion.h1>

            <motion.p
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-muted font-body"
            >
              {settings.heroSubtitle ||
                "Discover handcrafted Egyptian beauty and authentic international fragrances from world-class houses, packaged into exceptional value sets. Delivered to your doorstep with Cash on Delivery."}
            </motion.p>

            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Button
                size="lg"
                className="rounded-xl bg-primary px-7 py-6 text-sm font-bold uppercase tracking-wider text-white shadow-luxury hover:bg-primary-hover transition-all gap-2"
                asChild
              >
                <Link href={primaryLink}>
                  <span>{primaryText}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                size="lg"
                variant="outline"
                className="rounded-xl border-primary/30 bg-surface/80 px-7 py-6 text-sm font-bold uppercase tracking-wider text-ink hover:bg-blush transition-all"
                asChild
              >
                <Link href={secondaryLink}>
                  <span>{secondaryText}</span>
                </Link>
              </Button>
            </motion.div>

            {/* Quick Micro-Trust Pills */}
            <motion.div
              initial={shouldReduceMotion ? {} : { opacity: 0 }}
              animate={shouldReduceMotion ? {} : { opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-4 text-xs text-muted font-medium"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Cash on Delivery Only
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                100% Authentic Guarantee
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                All Egypt Governorates
              </span>
            </motion.div>
          </div>

          {/* Right Visual Image */}
          <motion.div
            initial={shouldReduceMotion ? {} : { opacity: 0, scale: 0.95 }}
            animate={shouldReduceMotion ? {} : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="lg:col-span-5 relative"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-line bg-blush shadow-luxury">
              {hasImage ? (
                <SafeImage
                  src={settings.heroImageUrl}
                  alt={settings.heroTitle || `${storeName} Collection`}
                  fill
                  className="object-cover"
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blush via-blush/70 to-primary/10 p-8 text-center">
                  <div className="space-y-3">
                    <p className="font-sans font-bold text-4xl text-ink">{storeName}</p>
                    <p className="text-xs uppercase tracking-widest text-muted">
                      Authentic Fragrances &amp; Egyptian Care
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
