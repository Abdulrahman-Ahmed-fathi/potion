import Link from "next/link";
import { Banknote, ShieldCheck } from "lucide-react";
import type { SiteSettings } from "@prisma/client";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { BRAND_NAME } from "@/lib/brand";

interface FooterProps {
  settings: SiteSettings;
}

export function Footer({ settings }: FooterProps) {
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp);
  const storeName = settings.storeName?.trim() || BRAND_NAME;

  return (
    <footer className="bg-[#1C120C] text-cream overflow-hidden border-t border-gold/20">
      {/* Top Value Strip */}
      <div className="border-b border-white/10 bg-[#160E09] py-4 px-4 lg:px-8">
        <div className="mx-auto max-w-container flex flex-wrap items-center justify-between gap-4 text-xs text-cream/70">
          <div className="flex items-center gap-2">
            <Banknote className="h-4 w-4 text-gold" />
            <span>Cash on Delivery only across all Egyptian governorates</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-gold" />
            <span>100% Genuine Partner Fragrances & Egyptian Craftsmanship</span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-container px-4 py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="font-display text-3xl font-bold text-cream tracking-tight block">
              {storeName}
            </Link>
            <p className="text-xs text-cream/70 leading-relaxed max-w-sm">
              {settings.tagline ||
                "Original fragrances from acclaimed international partner houses alongside handcrafted Egyptian perfumes, skincare, and hair care by POTION."}
            </p>
            <div className="pt-2 text-xs text-gold/90 font-medium">
              Made with pride in Egypt • Delivered nationwide
            </div>
          </div>

          {/* Shop by Type */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-bold tracking-[0.2em] text-gold">Shop Products</h4>
            <ul className="space-y-2.5 text-xs text-cream/75">
              <li><Link href="/products?type=PERFUME" className="hover:text-gold transition-colors">Perfumes</Link></li>
              <li><Link href="/products?type=SKINCARE" className="hover:text-gold transition-colors">Skincare</Link></li>
              <li><Link href="/products?type=HAIRCARE" className="hover:text-gold transition-colors">Haircare</Link></li>
              <li><Link href="/products?type=BODYCARE" className="hover:text-gold transition-colors">Body Care</Link></li>
              <li><Link href="/bundles" className="hover:text-gold transition-colors font-semibold text-gold">Value Bundles</Link></li>
              <li><Link href="/products" className="hover:text-gold transition-colors">All Products</Link></li>
            </ul>
          </div>

          {/* Brands */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-bold tracking-[0.2em] text-gold">Brands</h4>
            <ul className="space-y-2.5 text-xs text-cream/75">
              <li><Link href="/brands/potion" className="hover:text-gold transition-colors font-medium">POTION House Line</Link></li>
              <li><Link href="/brands" className="hover:text-gold transition-colors">Partner Brands Directory</Link></li>
              <li><Link href="/order-status" className="hover:text-gold transition-colors">Track Your Order</Link></li>
              <li><Link href="/about" className="hover:text-gold transition-colors">Our Story & Craft</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 text-xs uppercase font-bold tracking-[0.2em] text-gold">Customer Care</h4>
            <ul className="space-y-2 text-xs text-cream/75">
              {settings.phone && <li>Phone: {settings.phone}</li>}
              {settings.email && <li>Email: {settings.email}</li>}
              {settings.address && <li>Location: {settings.address}</li>}
            </ul>

            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              {settings.instagram && (
                <a href={settings.instagram} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                  Instagram
                </a>
              )}
              {settings.facebook && (
                <a href={settings.facebook} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                  Facebook
                </a>
              )}
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">
                  WhatsApp Support
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#120B07] py-6 text-center text-xs text-cream/50">
        © {new Date().getFullYear()} {storeName}. All rights reserved. Prices in EGP • Cash on delivery only.
      </div>
    </footer>
  );
}
