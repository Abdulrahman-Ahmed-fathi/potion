"use client";

import { useState, useEffect, useRef, useId } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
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
  slug: string;
  logoUrl: string | null;
  isOwn: boolean;
  _count: { products: number };
}

export function Navbar({ settings, brands = [], categories = [] }: NavbarProps) {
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

  return (
    <>
      <header
        ref={navRef}
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled || activeDropdown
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
              storeName={settings.storeName}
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
                className={`flex items-center gap-1.5 text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${
                  activeDropdown === "products" || pathname.startsWith("/products")
                    ? "text-primary font-semibold"
                    : "text-ink/80 hover:text-primary"
                }`}
              >
                <span>Products</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    activeDropdown === "products" ? "rotate-180 text-primary" : "opacity-60"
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
                className={`flex items-center gap-1.5 text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${
                  activeDropdown === "brands" || pathname.startsWith("/brands")
                    ? "text-primary font-semibold"
                    : "text-ink/80 hover:text-primary"
                }`}
              >
                <span>Brands</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    activeDropdown === "brands" ? "rotate-180 text-primary" : "opacity-60"
                  }`}
                />
              </button>
            </div>

            {/* 3. Bundles (No "Save" badge) */}
            <Link
              href="/bundles"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${
                pathname === "/bundles" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
              }`}
            >
              Bundles
            </Link>

            {/* 4. About */}
            <Link
              href="/about"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${
                pathname === "/about" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
              }`}
            >
              About
            </Link>

            {/* 5. Track Order */}
            <Link
              href="/order-status"
              className={`text-[13px] uppercase tracking-[0.08em] font-medium transition-colors py-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-primary ${
                pathname === "/order-status" ? "text-primary font-semibold" : "text-ink/80 hover:text-primary"
              }`}
            >
              Track Order
            </Link>
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2.5 text-ink/80 hover:text-primary hover:bg-blush/50 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Open search dialog"
            >
              <Search className="h-5 w-5" />
            </button>

            <WishlistIcon />
            <CartIcon onClick={() => setCartOpen(true)} />

            {/* Mobile Menu Button */}
            <button
              type="button"
              className="p-2.5 text-ink/80 hover:text-primary rounded-full lg:hidden focus-visible:outline-2 focus-visible:outline-primary"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </nav>

        {/* ============================================================== */}
        {/* DESKTOP MEGA MENU: BRANDS DROPDOWN (Matches Reference Layout) */}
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
              <div className="mx-auto max-w-container px-8 py-8">
                <div className="grid grid-cols-12 gap-8 items-stretch">
                  {/* Left Area: Eyebrow + Brand Tiles Grid */}
                  <div className="col-span-8 flex flex-col justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] font-semibold text-muted mb-4">
                        OUR BRANDS — {activeBrandCount}+ AND COUNTING
                      </p>

                      <div className="grid grid-cols-4 gap-3.5">
                        {displayBrands.length > 0 ? (
                          displayBrands.map((b) => (
                            <Link
                              key={b.id}
                              href={`/brands/${b.slug}`}
                              onClick={() => setActiveDropdown(null)}
                              className="group relative flex h-20 items-center justify-center rounded-2xl bg-canvas border border-line/60 p-3 transition-all hover:border-primary hover:shadow-xs hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-primary"
                            >
                              {b.logoUrl ? (
                                <SafeImage
                                  src={b.logoUrl}
                                  alt={b.name}
                                  fill
                                  sizes="160px"
                                  className="object-contain p-2.5 transition-transform group-hover:scale-105"
                                />
                              ) : (
                                <span className="font-sans font-semibold text-xs text-ink text-center line-clamp-1 group-hover:text-primary transition-colors">
                                  {b.name}
                                </span>
                              )}
                              {b.isOwn && (
                                <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-primary" title="POTION House Brand" />
                              )}
                            </Link>
                          ))
                        ) : (
                          <div className="col-span-4 py-8 text-center text-xs text-muted">
                            Loading brand directory...
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Area: Call to Action Card (Burgundy) */}
                  <div className="col-span-4">
                    <div className="h-full rounded-2xl bg-burgundy text-white p-7 flex flex-col justify-between shadow-sm relative overflow-hidden">
                      <div className="space-y-3 relative z-10">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-blush">
                          Authentic Atelier Standard
                        </span>
                        <h3 className="text-xl font-semibold leading-snug text-white">
                          One standard of luxury, original brands and the POTION line, all in one place.
                        </h3>
                      </div>

                      <div className="pt-6 relative z-10">
                        <Link
                          href="/brands"
                          onClick={() => setActiveDropdown(null)}
                          className="inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink shadow-sm transition-all hover:bg-blush hover:gap-3.5 focus-visible:outline-2 focus-visible:outline-white"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white">
                            <ArrowRight className="h-3 w-3" />
                          </span>
                          <span>ALL BRANDS</span>
                        </Link>
                      </div>

                      {/* Subtle background glow */}
                      <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-primary/20 blur-2xl pointer-events-none" />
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
                              {pt.label}
                            </h4>
                            <p className="text-[11px] text-muted mt-0.5 line-clamp-1">{pt.desc}</p>
                          </Link>

                          <ul className="space-y-2 border-t border-line/50 pt-2.5">
                            <li>
                              <Link
                                href={pt.href}
                                onClick={() => setActiveDropdown(null)}
                                className="text-xs text-muted hover:text-primary transition-colors block py-0.5"
                              >
                                All {pt.label}
                              </Link>
                            </li>
                            {typeCategories.slice(0, 4).map((c) => (
                              <li key={c.id}>
                                <Link
                                  href={`/products?type=${pt.type}&category=${c.slug}`}
                                  onClick={() => setActiveDropdown(null)}
                                  className="text-xs text-muted hover:text-primary transition-colors block py-0.5"
                                >
                                  {c.name}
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
                            Curated Offers
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-ink">
                          Explore Value Bundles & Gift Sets
                        </h3>
                        <p className="text-xs text-muted leading-relaxed">
                          Save proportionally on curated pairs and full care routines. Every single component costs less than buying it alone.
                        </p>
                      </div>

                      <div className="pt-6 flex items-center gap-3">
                        <Link
                          href="/bundles"
                          onClick={() => setActiveDropdown(null)}
                          className="btn-primary text-xs py-2.5 px-4"
                        >
                          Shop Bundles
                        </Link>
                        <Link
                          href="/products"
                          onClick={() => setActiveDropdown(null)}
                          className="text-xs font-medium text-ink hover:text-primary transition-colors px-2"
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
                <Search className="h-5 w-5 text-muted mr-3" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, brands, or notes..."
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted text-ink font-sans"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-1 text-muted hover:text-ink text-xs mr-2"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 text-muted hover:text-ink rounded-lg"
                  aria-label="Close search"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {/* Suggestions / Results */}
              <div className="max-h-96 overflow-y-auto p-4 space-y-4">
                {searching && (
                  <p className="text-center py-6 text-xs text-muted animate-pulse">
                    Searching catalog...
                  </p>
                )}

                {!searching && searchQuery.trim().length >= 2 && searchResults.products.length === 0 && searchResults.brands.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-ink">No products found for &quot;{searchQuery}&quot;</p>
                    <p className="text-xs text-muted mt-1">Try searching by category (e.g. Perfume, Skincare) or brand name.</p>
                  </div>
                )}

                {/* Brand matches */}
                {searchResults.brands.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">Brands</p>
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
                              {b.name}
                              {b.isOwn && <Sparkles className="h-3 w-3 text-primary" />}
                            </p>
                            <p className="text-[10px] text-muted">{b._count.products} products</p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-muted" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product matches */}
                {searchResults.products.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">Products</p>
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
                              alt={p.name}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-ink group-hover:text-primary truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-muted truncate">
                              {p.brand?.name || p.type}
                            </p>
                          </div>
                          <div className="text-right">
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
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted mb-2">Quick Browse</p>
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
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-canvas shadow-2xl lg:hidden"
              role="dialog"
              aria-label="Mobile Navigation"
            >
              <div className="flex items-center justify-between border-b border-line p-5 bg-surface">
                <BrandLogo
                  logoUrl={settings.logoUrl}
                  logoLightUrl={settings.logoLightUrl}
                  logoWidth={settings.logoWidth}
                  logoHeight={settings.logoHeight}
                  storeName={settings.storeName}
                  size="sm"
                />
                <button
                  type="button"
                  className="rounded-full p-2.5 text-ink/70 hover:bg-blush hover:text-primary min-h-[44px] min-w-[44px] flex items-center justify-center"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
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
                  <Search className="absolute left-3.5 h-4 w-4 text-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, brands..."
                    className="w-full rounded-xl border border-line bg-canvas pl-10 pr-4 py-3 text-xs text-ink focus:outline-none focus:ring-1 focus:ring-primary min-h-[44px]"
                  />
                </form>
              </div>

              {/* Mobile Links List */}
              <nav className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-muted px-2 mb-2">
                    Shop Categories
                  </p>
                  <div className="space-y-1">
                    {productTypes.map((pt) => (
                      <Link
                        key={pt.href}
                        href={pt.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                      >
                        <span>{pt.label}</span>
                        <ArrowRight className="h-4 w-4 text-muted" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="border-t border-line pt-3">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-muted px-2 mb-2">
                    Brands & Bundles
                  </p>
                  <div className="space-y-1">
                    <Link
                      href="/brands/potion"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl bg-blush text-sm font-bold text-primary border border-line min-h-[44px]"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" />
                        POTION House Line
                      </span>
                      <ArrowRight className="h-4 w-4 text-primary" />
                    </Link>

                    <Link
                      href="/brands"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                    >
                      <span>Original Partner Brands</span>
                      <ArrowRight className="h-4 w-4 text-muted" />
                    </Link>

                    {/* Bundles (NO Save badge) */}
                    <Link
                      href="/bundles"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-3 rounded-xl hover:bg-surface text-sm font-medium text-ink transition-colors min-h-[44px]"
                    >
                      <span>Bundles</span>
                      <ArrowRight className="h-4 w-4 text-muted" />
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
                      About POTION
                    </Link>
                    <Link
                      href="/order-status"
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-3 rounded-xl text-xs font-semibold text-ink/80 hover:bg-surface min-h-[44px] flex items-center"
                    >
                      Track Your Order
                    </Link>
                  </div>
                </div>
              </nav>

              {/* Bottom Quick Actions */}
              <div className="border-t border-line p-4 bg-surface flex items-center justify-between gap-3">
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-line text-xs font-semibold text-ink hover:bg-canvas min-h-[44px]"
                >
                  <Heart className="h-4 w-4 text-primary" /> Wishlist
                </Link>
                <Link
                  href="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover min-h-[44px]"
                >
                  <ShoppingBagIcon className="h-4 w-4" /> Cart
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
