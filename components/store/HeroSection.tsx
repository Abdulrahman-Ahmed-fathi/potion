"use client";

import Link from "next/link";
import { SafeImage } from "@/components/store/SafeImage";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import type { SiteSettings } from "@prisma/client";

interface HeroSectionProps {
  settings: SiteSettings;
}

export function HeroSection({ settings }: HeroSectionProps) {
  const hasImage = !!settings.heroImageUrl;
  const primaryText = settings.heroPrimaryCtaText || "Shop Products";
  const primaryLink = settings.heroPrimaryCtaLink || "/products";
  const secondaryText = settings.heroSecondaryCtaText || "View Bundles";
  const secondaryLink = settings.heroSecondaryCtaLink || "/bundles";

  return (
    <section className="relative overflow-hidden bg-cream pt-28 pb-16 lg:pt-36 lg:pb-24">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-gold/15 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative mx-auto max-w-container px-4 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Text Content */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1 text-xs font-bold text-brown uppercase tracking-wider"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>POTION Egyptian House & Original Brands</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="font-display text-4xl sm:text-5xl md:text-6xl xl:text-7xl font-bold leading-[1.08] text-black tracking-tight"
            >
              {settings.heroTitle || "Luxury Perfumes, Care & Curated Bundles"}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-black/70 font-body"
            >
              {settings.heroSubtitle ||
                "Discover handcrafted Egyptian beauty and authentic international fragrances from world-class houses, packaged into exceptional value sets. Delivered to your doorstep with Cash on Delivery."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Button
                size="lg"
                className="rounded-xl bg-brown px-7 py-6 text-sm font-bold uppercase tracking-wider text-cream shadow-luxury hover:bg-brown-light transition-all gap-2"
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
                className="rounded-xl border-brown/30 bg-white/80 px-7 py-6 text-sm font-bold uppercase tracking-wider text-brown hover:bg-cream transition-all"
                asChild
              >
                <Link href={secondaryLink}>
                  <span>{secondaryText}</span>
                </Link>
              </Button>
            </motion.div>

            {/* Quick Micro-Trust Pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center gap-y-2 gap-x-6 pt-4 text-xs text-black/60 font-medium"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" />
                Cash on Delivery Only
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" />
                100% Authentic Guarantee
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" />
                All Egypt Governorates
              </span>
            </motion.div>
          </div>

          {/* Right Visual Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="lg:col-span-5 relative"
          >
            <div className="relative aspect-[3/4] overflow-hidden rounded-3xl border border-cream-dark bg-cream-dark shadow-luxury">
              {hasImage ? (
                <SafeImage
                  src={settings.heroImageUrl}
                  alt={settings.heroTitle || "POTION Collection"}
                  fill
                  className="object-cover"
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 40vw"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-cream via-cream-dark to-gold/20 p-8 text-center">
                  <div className="space-y-3">
                    <p className="font-display text-4xl font-bold text-brown">POTION</p>
                    <p className="text-xs uppercase tracking-widest text-black/60">
                      Authentic Fragrances & Egyptian Care
                    </p>
                  </div>
                </div>
              )}

              {/* Floating Value Pill */}
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/40 bg-white/90 p-4 backdrop-blur-md shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-brown uppercase tracking-wider">
                      Special Offer
                    </p>
                    <p className="text-xs font-semibold text-black">
                      Save up to 30% on Curated Bundles
                    </p>
                  </div>
                  <Link
                    href="/bundles"
                    className="rounded-lg bg-gold px-3 py-1.5 text-xs font-bold text-brown hover:bg-gold/90 transition-colors"
                  >
                    Explore
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
