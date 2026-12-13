"use client";

import { useState, useEffect, useRef, useId } from "react";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";
import { Link, useRouter, usePathname } from "@/i18n/routing";
import { SafeImage } from "@/components/store/SafeImage";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Heart,
  ShoppingBag as ShoppingBagIcon,
  Search,
  ChevronDown,
  Sparkles,
  ArrowRight,
  Package,
} from "lucide-react";
import { CartIcon } from "./CartIcon";
import { CartDrawer } from "./CartDrawer";
import { WishlistIcon } from "./WishlistIcon";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LanguageSwitcher } from "@/components/store/LanguageSwitcher";
import { formatPrice } from "@/lib/utils";
import type { SiteSettings, Brand, Category } from "@prisma/client";

interface NavbarProps {
  settings: SiteSettings;
  brands?: Brand[];
  categories?: (Category & { _count?: { products: number } })[];
}

interface SearchProductResult {
  id: string;
  name: string;
  nameAr?: string | null;
  slug: string;
  price: number;
  comparePrice: number | null;
  imageUrl: string;
  type: string;
  brand: { name: string; slug: string; isOwn: boolean } | null;
}

interface SearchBrandResult {
  id: string;
  name: string;
  nameAr?: string | null;
  slug: string;
  logoUrl: string | null;
  isOwn: boolean;
  _count: { products: number };
}

export function Navbar({ settings, brands = [], categories = [] }: NavbarProps) {
  const locale = useLocale();
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const displayStoreName = localized(settings, "storeName", locale) || settings.storeName;
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Live Search State
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    products: SearchProductResult[];
    brands: SearchBrandResult[];
  }>({ products: [], brands: [] });
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dropdown states for Desktop Mega Menus
  const [activeDropdown, setActiveDropdown] = useState<"products" | "brands" | null>(null);
  const hoverOpenTimeout = useRef<NodeJS.Timeout | null>(null);
  const hoverCloseTimeout = useRef<NodeJS.Timeout | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const brandsDropdownId = useId();
  const productsDropdownId = useId();

  // Scroll detection
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Body scroll lock on mobile drawer open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Close menus on route change
  useEffect(() => {
    setActiveDropdown(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Handle outside clicks to close dropdowns
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Handle Escape key to close dropdowns / search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveDropdown(null);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Debounced live search
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setSearchResults({ products: [], brands: [] });
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    } else {
      setSearchQuery("");
      setSearchResults({ products: [], brands: [] });
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  // Hover delay helpers
  const handleDropdownMouseEnter = (menu: "products" | "brands") => {
    if (hoverCloseTimeout.current) clearTimeout(hoverCloseTimeout.current);
    hoverOpenTimeout.current = setTimeout(() => {
      setActiveDropdown(menu);
    }, 120);
  };

  const handleDropdownMouseLeave = () => {
    if (hoverOpenTimeout.current) clearTimeout(hoverOpenTimeout.current);
    hoverCloseTimeout.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 200);
  };

  // Curate brands for dropdown: own brand first, then by sortOrder, up to 12
  const sortedBrands = [...brands].sort((a, b) => {
    if (a.isOwn && !b.isOwn) return -1;
    if (!a.isOwn && b.isOwn) return 1;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
  const displayBrands = sortedBrands.slice(0, 12);
  const activeBrandCount = brands.length > 0 ? brands.length : 16;

  // Product types configuration
  const productTypes = [
    { label: "Perfumes", type: "PERFUME", href: "/products?type=PERFUME", desc: "House blends & original fragrances" },
    { label: "Skincare", type: "SKINCARE", href: "/products?type=SKINCARE", desc: "Nourishing serums & treatments" },
    { label: "Haircare", type: "HAIRCARE", href: "/products?type=HAIRCARE", desc: "Revitalizing oils & care" },
    { label: "Body Care", type: "BODYCARE", href: "/products?type=BODYCARE", desc: "Botanical lotions & polishes" },
  ];
  const typeLabel = (type: string) => locale === "ar"
    ? ({ PERFUME: "العطور", SKINCARE: "العناية بالبشرة", HAIRCARE: "العناية بالشعر", BODYCARE: "العناية بالجسم" } as Record<string, string>)[type] || type
    : productTypes.find((item) => item.type === type)?.label || type;

  return (
    <>
      <header
        ref={navRef}
        className={`fixed top-0 start-0 end-0 z-40 transition-all duration-300 ${scrolled || activeDropdown
            ? "bg-surface/95 backdrop-blur-md shadow-xs border-b border-line"
            : "bg-canvas/90 backdrop-blur-sm border-b border-line/60"
          }`}
      >
        <nav className="mx-auto flex max-w-container items-center justify-between px-4 py-3 sm:py-3.5 lg:px-8">
          {/* Brand Logo */}
          <div className="flex items-center">
            <BrandLogo
              logoUrl={settings.logoUrl}
              logoLightUrl={settings.logoLightUrl}
              logoWidth={settings.logoWidth}
              logoHeight={settings.logoHeight}
              storeName={displayStoreName}
              priority
              size="header"
            />
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden items-center gap-7 lg:flex">
            {/* 1. Products Mega Menu Trigger */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter("products")}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                type="button"
                onClick={() => setActiveDropdown(activeDropdown === "products" ? null : "products")}
                aria-expanded={activeDropdown === "products"}
                aria-controls={productsDropdownId}
                className={`flex items-center gap-1.5 text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${activeDropdown === "products" || pathname.startsWith("/products")
                    ? "text-primary font-semibold"
                    : "text-ink/80 hover:text-primary"
                  }`}
              >
                <span>{t("products")}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${activeDropdown === "products" ? "rotate-180 text-primary" : "opacity-60"
                    }`}
                />
              </button>
            </div>

            {/* 2. Brands Mega Menu Trigger */}
            <div
              className="relative"
              onMouseEnter={() => handleDropdownMouseEnter("brands")}
              onMouseLeave={handleDropdownMouseLeave}
            >
              <button
                type="button"
                onClick={() => setActiveDropdown(activeDropdown === "brands" ? null : "brands")}
                aria-expanded={activeDropdown === "brands"}
                aria-controls={brandsDropdownId}
                className={`flex items-center gap-1.5 text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${activeDropdown === "brands" || pathname.startsWith("/brands")
                    ? "text-primary font-semibold"
                    : "text-ink/80 hover:text-primary"
                  }`}
              >
                <span>{t("brands")}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${activeDropdown === "brands" ? "rotate-180 text-primary" : "opacity-60"
                    }`}
                />
              </button>
            </div>

            {/* 3. Bundles (No "Save" badge) */}
            <Link
              href="/bundles"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${pathname === "/bundles" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
                }`}
            >
              {t("bundles")}
            </Link>

            {/* 4. About */}
            <Link
              href="/about"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${pathname === "/about" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
                }`}
            >
              {t("about")}
            </Link>

            {/* 5. Track Order */}
            <Link
              href="/order-status"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${pathname === "/order-status" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
                }`}
            >
              {t("trackOrder")}
            </Link>
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2.5 text-ink/80 hover:text-primary hover:bg-blush/50 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-primary"
              aria-label={locale === "ar" ? "فتح البحث" : "Open search dialog"}
            >
              <Search className="h-5 w-5" />
            </button>

            <div className="hidden sm:flex items-center">
              <LanguageSwitcher variant="header" />
            </div>
            <WishlistIcon />
            <CartIcon onClick={() => setCartOpen(true)} />

            {/* Mobile Menu Button */}
            <button
              type="button"
              className="p-2.5 text-ink/80 hover:text-primary rounded-full lg:hidden focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => setMobileOpen(true)}
              aria-label={locale === "ar" ? "فتح قائمة التنقل" : "Open navigation menu"}
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </nav>


        
{/* ============================================================== */}
{/* DESKTOP MEGA MENU: BRANDS DROPDOWN */}
{/* ============================================================== */}
<AnimatePresence>
  {activeDropdown === "brands" && (
    <motion.div
      id={brandsDropdownId}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      onMouseEnter={() => handleDropdownMouseEnter("brands")}
      onMouseLeave={handleDropdownMouseLeave}
      className="hidden lg:block border-t border-line bg-surface shadow-luxury"
    >
      <div className="mx-auto max-w-container px-8 py-5">
        <div className="grid grid-cols-12 items-stretch gap-6">

          {/* Left Area: Compact Circular Brands Showcase */}
          <div className="col-span-8 flex flex-col">

            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {locale === "ar" ? `${activeBrandCount}+ علامة تجارية` : `OUR BRANDS — ${activeBrandCount}+ AND COUNTING`}
            </p>

            <div className="grid grid-cols-4 gap-x-3 gap-y-3">

              {displayBrands.length > 0 ? (
                displayBrands.map((b) => (
                  <Link
                    key={b.id}
                    href={`/brands/${b.slug}`}
                    aria-label={`Explore ${localized(b, "name", locale)} products`}
                    onClick={() => setActiveDropdown(null)}
                    className="group flex min-w-0 flex-col items-center text-center focus-visible:outline-none"
                  >

                    {/* Compact Circular Image + Decorative Ring */}
                    <div className="relative aspect-square w-full max-w-[96px]">

                      {/* Image Container */}
                      <div className="absolute inset-[8px] overflow-hidden rounded-full border-[4px] border-white bg-white shadow-[0_3px_12px_rgba(0,0,0,0.10)]">

                        {b.logoUrl ? (
                          <SafeImage
                            src={b.logoUrl}
                            alt={localized(b, "name", locale)}
                            width={180}
                            height={180}
                            className="h-full w-full object-contain p-2 transition-transform duration-700 group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-blush/40">
                            <span className="font-serif text-xl font-bold text-primary">
                              {b.name.slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                        )}

                      </div>

                      {/* Hand-Drawn Burgundy Ring */}
                      <svg
                        viewBox="0 0 220 220"
                        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible transition-transform duration-500 group-hover:rotate-[-8deg]"
                        fill="none"
                        aria-hidden="true"
                      >
                        {/* White Outline */}
                        <path
                          d="M 176 29 C 203 50, 214 88, 203 124 C 194 156, 173 183, 144 194"
                          stroke="white"
                          strokeWidth="17"
                          strokeLinecap="round"
                        />

                        <path
                          d="M 37 177 C 12 153, 5 116, 17 79 C 29 42, 61 17, 99 13"
                          stroke="white"
                          strokeWidth="17"
                          strokeLinecap="round"
                        />

                        {/* Burgundy Main Ring */}
                        <path
                          d="M 176 29 C 203 50, 214 88, 203 124 C 194 156, 173 183, 144 194"
                          stroke="#86152D"
                          strokeWidth="12"
                          strokeLinecap="round"
                        />

                        <path
                          d="M 37 177 C 12 153, 5 116, 17 79 C 29 42, 61 17, 99 13"
                          stroke="#86152D"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />

                        {/* Secondary Fine Decorative Line */}
                        <path
                          d="M 185 39 C 207 69, 207 111, 188 143"
                          stroke="#86152D"
                          strokeWidth="2"
                          strokeLinecap="round"
                          opacity="0.65"
                        />

                        <path
                          d="M 28 153 C 16 122, 21 84, 43 57"
                          stroke="#86152D"
                          strokeWidth="2"
                          strokeLinecap="round"
                          opacity="0.65"
                        />
                      </svg>

                      {/* POTION House Brand Indicator */}
                      {b.isOwn && (
                        <span
                          className="absolute end-1 top-1 z-10 h-2.5 w-2.5 rounded-full border-2 border-white bg-primary"
                          title="POTION House Brand"
                        />
                      )}

                    </div>

                    {/* Brand Name */}
                    <h3 className="mt-2 w-full truncate px-1 font-serif text-xs font-bold text-ink transition-colors duration-300 group-hover:text-primary">
                      {localized(b, "name", locale)}
                    </h3>

                  </Link>
                ))
              ) : (
                <div className="col-span-4 py-5 text-center text-xs text-muted">
                  Loading brand directory...
                </div>
              )}

            </div>
          </div>

          {/* Right Area: Call to Action Card */}
          <div className="col-span-4">
            <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-burgundy p-5 text-white shadow-sm">

              <div className="relative z-10 space-y-2">

                <span className="text-[10px] font-semibold uppercase tracking-wider text-blush">
                  Authentic Atelier Standard
                </span>

                <h3 className="text-lg font-semibold leading-snug text-white">
                  One standard of luxury, original brands and the POTION line, all in one place.
                </h3>

              </div>

              <div className="relative z-10 pt-4">
                <Link
                  href="/brands"
                  onClick={() => setActiveDropdown(null)}
                  className="inline-flex items-center gap-3 rounded-full bg-white px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink shadow-sm transition-all hover:bg-blush hover:gap-3.5 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white">
                    <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                  </span>

                  <span>{locale === "ar" ? "كل العلامات" : "ALL BRANDS"}</span>
                </Link>
              </div>

              {/* Background Glow */}
              <div className="pointer-events-none absolute -bottom-10 -end-10 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />

            </div>
          </div>

        </div>
      </div>
    </motion.div>
  )}
</AnimatePresence>



        {/* ============================================================== */}
        {/* DESKTOP MEGA MENU: PRODUCTS DROPDOWN */}
        {/* ============================================================== */}
        <AnimatePresence>
          {activeDropdown === "products" && (
            <motion.div
              id={productsDropdownId}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              onMouseEnter={() => handleDropdownMouseEnter("products")}
              onMouseLeave={handleDropdownMouseLeave}
              className="hidden lg:block border-t border-line bg-surface shadow-luxury"
            >
              <div className="mx-auto max-w-container px-8 py-8">
                <div className="grid grid-cols-12 gap-8 items-stretch">
                  {/* Product Type Columns */}
                  <div className="col-span-8 grid grid-cols-4 gap-6">
                    {productTypes.map((pt) => {
                      const typeCategories = categories.filter((c) =>
                        c.name.toLowerCase().includes(pt.label.toLowerCase()) ||
                        (pt.type === "PERFUME" && c.name.toLowerCase().includes("parfum"))
                      );

                      return (
                        <div key={pt.type} className="space-y-3">
                          <Link
                            href={pt.href}
                            onClick={() => setActiveDropdown(null)}
                            className="group block"
                          >
                            <h4 className="text-sm font-semibold text-ink group-hover:text-primary transition-colors">
                              {typeLabel(pt.type)}
                            </h4>
                            <p className="text-[11px] text-muted mt-0.5 line-clamp-1">{locale === "ar" ? ({ PERFUME: "عطور أصلية وتركيبات POTION", SKINCARE: "سيروم وعلاجات مغذية", HAIRCARE: "زيوت ومنتجات عناية بالشعر", BODYCARE: "لوشن ومقشرات نباتية" } as Record<string, string>)[pt.type] : pt.desc}</p>
                          </Link>

                          <ul className="space-y-2 border-t border-line/50 pt-2.5">
                            <li>
                              <Link
                                href={pt.href}
                                onClick={() => setActiveDropdown(null)}
                                className="text-xs text-muted hover:text-primary transition-colors block py-0.5"
                              >
                                {locale === "ar" ? `كل ${typeLabel(pt.type)}` : `All ${pt.label}`}
                              </Link>
                            </li>
                            {typeCategories.slice(0, 4).map((c) => (
                              <li key={c.id}>
                                <Link
                                  href={`/products?type=${pt.type}&category=${c.slug}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="text-xs text-muted hover:text-primary transition-colors block py-0.5"
                                >
                                  {localized(c, "name", locale)}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right Feature Card */}
                  <div className="col-span-4">
                    <div className="h-full rounded-2xl bg-canvas border border-line p-6 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-primary">
                          <Package className="h-5 w-5" />
                          <span className="text-xs font-semibold uppercase tracking-wider">
                            {locale === "ar" ? "عروض مختارة" : "Curated Offers"}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-ink">
                          {locale === "ar" ? "اكتشف الباقات ومجموعات الهدايا" : "Explore Value Bundles & Gift Sets"}
                        </h3>
                        <p className="text-xs text-muted leading-relaxed">
                          Save proportionally on curated pairs and full care routines. Every single component costs less than buying it alone.
                        </p>
                      </div>

                      <div className="pt-6 flex items-center gap-3">
                        <Link
                          href="/products"
                          onClick={() => setActiveDropdown(null)}
                          className="btn-primary text-xs py-2.5 px-4"
                        >
                          View all products →
                        </Link>

                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ============================================================== */}
      {/* LIVE SEARCH MODAL */}
      {/* ============================================================== */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-ink/60 backdrop-blur-sm"
              onClick={() => setSearchOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              className="relative w-full max-w-xl rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden z-10"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center border-b border-line px-4 py-3 bg-canvas">
                <Search className="h-5 w-5 text-muted me-3" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted text-ink font-sans"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-1 text-muted hover:text-ink text-xs me-2"
                  >
                    {locale === "ar" ? "مسح" : "Clear"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 text-muted hover:text-ink rounded-lg"
                  aria-label={t("close")}
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {/* Suggestions / Results */}
              <div className="max-h-96 overflow-y-auto p-4 space-y-4">
                {searching && (
                  <p className="text-center py-6 text-xs text-muted animate-pulse">
                    {locale === "ar" ? "جارٍ البحث في المتجر..." : "Searching catalog..."}
                  </p>
                )}

                {!searching && searchQuery.trim().length >= 2 && searchResults.products.length === 0 && searchResults.brands.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-ink">{locale === "ar" ? `لا توجد نتائج عن "${searchQuery}"` : `No products found for "${searchQuery}"`}</p>
                    <p className="text-xs text-muted mt-1">{locale === "ar" ? "جرّب البحث حسب نوع المنتج أو العلامة التجارية." : "Try searching by category or brand name."}</p>
                  </div>
                )}

                {/* Brand matches */}
                {searchResults.brands.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">{t("brands")}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.brands.map((b) => (
                        <Link
                          key={b.id}
                          href={`/brands/${b.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between p-2.5 rounded-xl border border-line bg-canvas hover:border-primary transition-colors"
                        >
                          <div>
                            <p className="text-xs font-bold text-ink flex items-center gap-1">
                              {localized(b, "name", locale)}
                              {b.isOwn && <Sparkles className="h-3 w-3 text-primary" />}
                            </p>
                            <p className="text-[10px] text-muted">{b._count.products} {locale === "ar" ? "منتج" : "products"}</p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-muted rtl:rotate-180" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product matches */}
                {searchResults.products.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">{t("products")}</p>
                    <div className="space-y-1.5">
                      {searchResults.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-canvas transition-colors group"
                        >
                          <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-blush">
                            <SafeImage
                              src={p.imageUrl}
                              alt={localized(p, "name", locale)}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-ink group-hover:text-primary truncate">
                              {localized(p, "name", locale)}
                            </p>
                            <p className="text-[10px] text-muted truncate">
                              {localized(p.brand, "name", locale) || typeLabel(p.type)}
                            </p>
                          </div>
                          <div className="text-end">
                            <span className="text-xs font-bold text-primary">
                              {formatPrice(p.price)}
                            </span>
                            {p.comparePrice && (
                              <span className="block text-[10px] text-muted line-through">
                                {formatPrice(p.comparePrice)}
                              </span>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Shortcuts when search box is empty */}
                {!searchQuery && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">{locale === "ar" ? "تصفح سريع" : "Quick Browse"}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {["Perfumes", "Skincare", "Haircare", "Body Care", "Bundles", "POTION"].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (tag === "Bundles") {
                              setSearchOpen(false);
                              router.push("/bundles");
                            } else if (tag === "POTION") {
                              setSearchOpen(false);
                              router.push("/brands/potion");
                            } else {
                              setSearchQuery(tag);
                            }
                          }}
                          className="text-xs px-3 py-1.5 rounded-full border border-line bg-canvas hover:bg-blush hover:border-primary transition-colors text-ink/80"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================== */}
      {/* MOBILE DRAWER NAVIGATION (Clean tokens, >= 44px tap targets) */}
      {/* ============================================================== */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-ink/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: locale === "ar" ? "-100%" : "100%" }}
              animate={{ x: 0 }}
              exit={{ x: locale === "ar" ? "-100%" : "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 end-0 z-50 flex w-full max-w-sm flex-col bg-canvas shadow-2xl lg:hidden"
              role="dialog"
              aria-label={locale === "ar" ? "قائمة التنقل" : "Mobile Navigation"}
            >
              <div className="flex items-center justify-between border-b border-line p-5 bg-surface">
                <BrandLogo
                  logoUrl={settings.logoUrl}
                  logoLightUrl={settings.logoLightUrl}
                  logoWidth={settings.logoWidth}
                  logoHeight={settings.logoHeight}
                  storeName={displayStoreName}
                  size="sm"
                />
                <button
                  type="button"
                  className="rounded-full p-2.5 -me-2 text-ink/70 hover:bg-blush hover:text-primary min-h-[44px] min-w-[44px] flex items-center justify-center"
                  onClick={() => setMobileOpen(false)}
                  aria-label={t("close")}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mobile Search input */}
              <div className="p-4 border-b border-line bg-surface">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!searchQuery.trim()) return;
                    setMobileOpen(false);
                    router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
                  }}
                  className="relative flex items-center"
                >
                    <Search className="absolute start-3.5 h-4 w-4 text-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={locale === "ar" ? "ابحث عن المنتجات والعلامات..." : "Search products, brands..."}
                    className="w-full rounded-xl border border-line bg-canvas ps-10 pe-4 py-3 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-primary min-h-[44px]"
                  />
                </form>
              </div>

              {/* Mobile Links List */}
              <nav className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-muted px-2 mb-2">
                    {locale === "ar" ? "تسوق حسب النوع" : "Shop Categories"}
                  </p>
                  <div className="space-y-1">
                    {productTypes.map((pt) => (
                      <Link
                        key={pt.href}
                        href={pt.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                      >
                        <span>{typeLabel(pt.type)}</span>
                        <ArrowRight className="h-4 w-4 text-muted rtl:rotate-180" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-3">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-muted px-2 mb-2">
                    {locale === "ar" ? "العلامات والباقات" : "Brands & Bundles"}
                  </p>
                  <div className="space-y-1">
                    <Link
                      href="/brands/potion"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl bg-blush text-sm font-bold text-primary border border-line min-h-[44px]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" />
                        {locale === "ar" ? "مجموعة POTION" : "POTION House Line"}
                      </span>
                      <ArrowRight className="h-4 w-4 text-primary rtl:rotate-180" />
                    </Link>

                    <Link
                      href="/brands"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                    >
                      <span>{locale === "ar" ? "علامات تجارية أصلية" : "Original Partner Brands"}</span>
                      <ArrowRight className="h-4 w-4 text-muted rtl:rotate-180" />
                    </Link>

                    {/* Bundles (NO Save badge) */}
                    <Link
                      href="/bundles"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                    >
                      <span>{t("bundles")}</span>
                      <ArrowRight className="h-4 w-4 text-muted rtl:rotate-180" />
                    </Link>
                  </div>
                </div>

                <div className="border-t border-line pt-3">
                  <div className="space-y-1">
                    <Link
                      href="/about"
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-3 rounded-xl text-xs font-semibold text-ink/80 hover:bg-surface min-h-[44px] flex items-center"
                    >
                      {locale === "ar" ? "عن POTION" : "About POTION"}
                    </Link>
                    <Link
                      href="/order-status"
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-3 rounded-xl text-xs font-semibold text-ink/80 hover:bg-surface min-h-[44px] flex items-center"
                    >
                      {locale === "ar" ? "تتبع طلبك" : "Track Your Order"}
                    </Link>
                  </div>
                </div>
              </nav>

              {/* Bottom Quick Actions */}
              <div className="border-t border-line p-4 bg-surface space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-line text-xs font-semibold text-ink hover:bg-canvas min-h-[44px]"
                  >
                    <Heart className="h-4 w-4 text-primary" /> {t("wishlist")}
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover min-h-[44px]"
                  >
                    <ShoppingBagIcon className="h-4 w-4" /> {t("cart")}
                  </Link>
                </div>
                <LanguageSwitcher variant="mobile" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
