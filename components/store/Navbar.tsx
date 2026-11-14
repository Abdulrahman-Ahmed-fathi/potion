"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
} from "lucide-react";
import { CartIcon } from "./CartIcon";
import { CartDrawer } from "./CartDrawer";
import { WishlistIcon } from "./WishlistIcon";
import { formatPrice } from "@/lib/utils";
import type { SiteSettings } from "@prisma/client";

interface NavbarProps {
  settings: SiteSettings;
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

export function Navbar({ settings }: NavbarProps) {
  const router = useRouter();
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
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // Debounced Live Search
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

  const productTypes = [
    { label: "All Products", href: "/products", desc: "View the complete POTION catalog" },
    { label: "Perfumes", href: "/products?type=PERFUME", desc: "Original fragrances & house blends" },
    { label: "Skincare", href: "/products?type=SKINCARE", desc: "Formulated facial treatments" },
    { label: "Haircare", href: "/products?type=HAIRCARE", desc: "Nourishing oils & shampoos" },
    { label: "Body Care", href: "/products?type=BODYCARE", desc: "Lotions, washes & scrubs" },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled || activeDropdown
            ? "bg-cream/95 backdrop-blur-md shadow-luxury-sm border-b border-cream-dark"
            : "bg-cream/80 backdrop-blur-sm"
        }`}
      >
        <nav className="mx-auto flex max-w-container items-center justify-between px-4 py-3.5 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="font-display text-2xl font-bold tracking-tight text-brown flex items-center gap-2"
          >
            {settings.logoUrl ? (
              <SafeImage
                src={settings.logoUrl}
                alt={settings.storeName || "POTION"}
                width={120}
                height={36}
                className="h-8 sm:h-9 w-auto object-contain"
              />
            ) : (
              <span className="font-display font-bold text-2xl tracking-wider text-brown">
                {settings.storeName || "POTION"}
              </span>
            )}
          </Link>

          {/* Desktop Navigation Links & Mega Menus */}
          <div className="hidden items-center gap-7 lg:flex">
            {/* Products Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("products")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link
                href="/products"
                className={`flex items-center gap-1 text-xs uppercase tracking-widest font-semibold transition-colors py-2 ${
                  activeDropdown === "products" ? "text-brown" : "text-black/80 hover:text-brown"
                }`}
              >
                Products <ChevronDown className="h-3 w-3 opacity-60" />
              </Link>

              {activeDropdown === "products" && (
                <div className="absolute top-full left-0 w-72 rounded-2xl border border-cream-dark bg-white p-3 shadow-luxury animate-in fade-in-50 duration-200">
                  <div className="space-y-1">
                    {productTypes.map((pt) => (
                      <Link
                        key={pt.href}
                        href={pt.href}
                        onClick={() => setActiveDropdown(null)}
                        className="block rounded-xl p-2.5 hover:bg-cream/50 transition-colors"
                      >
                        <p className="text-xs font-bold text-black">{pt.label}</p>
                        <p className="text-[11px] text-black/50">{pt.desc}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Brands Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("brands")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link
                href="/brands"
                className={`flex items-center gap-1 text-xs uppercase tracking-widest font-semibold transition-colors py-2 ${
                  activeDropdown === "brands" ? "text-brown" : "text-black/80 hover:text-brown"
                }`}
              >
                Brands <ChevronDown className="h-3 w-3 opacity-60" />
              </Link>

              {activeDropdown === "brands" && (
                <div className="absolute top-full left-0 w-80 rounded-2xl border border-cream-dark bg-white p-3.5 shadow-luxury animate-in fade-in-50 duration-200">
                  <div className="mb-2 pb-2 border-b border-cream-dark">
                    <Link
                      href="/brands/potion"
                      onClick={() => setActiveDropdown(null)}
                      className="block rounded-xl bg-gold/10 p-3 hover:bg-gold/15 transition-colors border border-gold/30"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-brown flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-gold" />
                          POTION House Line
                        </span>
                        <span className="text-[10px] bg-white rounded-full px-2 py-0.5 font-bold text-brown shadow-xs">
                          Manufactured
                        </span>
                      </div>
                      <p className="text-[11px] text-black/60 mt-1">
                        Original perfumes, skincare & haircare made in Egypt
                      </p>
                    </Link>
                  </div>

                  <Link
                    href="/brands"
                    onClick={() => setActiveDropdown(null)}
                    className="flex items-center justify-between p-2 text-xs font-semibold text-black/80 hover:text-brown rounded-lg hover:bg-cream/40 transition-colors"
                  >
                    <span>Original Partner Brands</span>
                    <ArrowRight className="h-3 w-3 text-black/40" />
                  </Link>
                  <p className="px-2 text-[10px] text-black/50">
                    100% authentic curated fragrance lines from top houses
                  </p>
                </div>
              )}
            </div>

            {/* Bundles Link */}
            <Link
              href="/bundles"
              className="flex items-center gap-1.5 text-xs uppercase tracking-widest font-semibold text-black/80 hover:text-brown transition-colors py-2"
            >
              <span>Bundles</span>
              <span className="rounded-full bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-brown">
                Save
              </span>
            </Link>

            <Link
              href="/about"
              className="text-xs uppercase tracking-widest font-semibold text-black/80 hover:text-brown transition-colors py-2"
            >
              About
            </Link>

            <Link
              href="/order-status"
              className="text-xs uppercase tracking-widest font-semibold text-black/80 hover:text-brown transition-colors py-2"
            >
              Track Order
            </Link>
          </div>

          {/* Action Icons: Search, Wishlist, Cart, Mobile Toggle */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-black/75 hover:text-brown hover:bg-cream-dark/50 rounded-full transition-colors"
              aria-label="Open search"
            >
              <Search className="h-5 w-5" />
            </button>

            <WishlistIcon />
            <CartIcon onClick={() => setCartOpen(true)} />

            <button
              type="button"
              className="p-2 text-black/75 hover:text-brown rounded-full lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </nav>
      </header>

      {/* Live Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setSearchOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              className="relative w-full max-w-xl rounded-2xl border border-cream-dark bg-white shadow-2xl overflow-hidden z-10"
            >
              <form onSubmit={handleSearchSubmit} className="flex items-center border-b border-cream-dark px-4 py-3 bg-cream/20">
                <Search className="h-5 w-5 text-black/40 mr-3" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, brands, or notes..."
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:text-black/40 text-black font-body"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="p-1 text-black/40 hover:text-black text-xs mr-2"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 text-black/40 hover:text-black"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              {/* Suggestions / Results */}
              <div className="max-h-96 overflow-y-auto p-4 space-y-4">
                {searching && (
                  <p className="text-center py-6 text-xs text-black/40 animate-pulse">
                    Searching catalog...
                  </p>
                )}

                {!searching && searchQuery.trim().length >= 2 && searchResults.products.length === 0 && searchResults.brands.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-black/60">No products found for &quot;{searchQuery}&quot;</p>
                    <p className="text-xs text-black/40 mt-1">Try searching by category (e.g. Perfume, Skincare) or brand name.</p>
                  </div>
                )}

                {/* Brand matches */}
                {searchResults.brands.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-black/40 mb-2">Brands</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {searchResults.brands.map((b) => (
                        <Link
                          key={b.id}
                          href={`/brands/${b.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between p-2 rounded-xl border border-cream-dark hover:bg-cream/40 transition-colors"
                        >
                          <div>
                            <p className="text-xs font-bold text-black flex items-center gap-1">
                              {b.name}
                              {b.isOwn && <Sparkles className="h-3 w-3 text-gold" />}
                            </p>
                            <p className="text-[10px] text-black/50">{b._count.products} products</p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-black/30" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product matches */}
                {searchResults.products.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-black/40 mb-2">Products</p>
                    <div className="space-y-1.5">
                      {searchResults.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-cream/40 transition-colors group"
                        >
                          <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-cream-dark">
                            <SafeImage
                              src={p.imageUrl}
                              alt={p.name}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-black group-hover:text-brown truncate">
                              {p.name}
                            </p>
                            <p className="text-[10px] text-black/50 truncate">
                              {p.brand?.name || p.type}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-brown">
                              {formatPrice(p.price)}
                            </span>
                            {p.comparePrice && (
                              <span className="block text-[10px] text-black/40 line-through">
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
                    <p className="text-[10px] uppercase tracking-wider font-bold text-black/40 mb-2">Quick Browse</p>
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
                          className="text-xs px-2.5 py-1 rounded-full border border-cream-dark bg-cream/30 hover:bg-gold/20 hover:border-gold/40 transition-colors text-black/70"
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

      {/* Mobile Drawer Navigation (Large tap targets & full responsiveness) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-cream shadow-luxury lg:hidden"
              role="dialog"
              aria-label="Mobile Navigation"
            >
              <div className="flex items-center justify-between border-b border-cream-dark p-5 bg-white">
                <span className="font-display text-xl font-bold text-brown">
                  {settings.storeName || "POTION"}
                </span>
                <button
                  type="button"
                  className="rounded-full p-2 text-black/70 hover:bg-cream hover:text-brown"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mobile Search input */}
              <div className="p-4 border-b border-cream-dark bg-cream/40">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!searchQuery.trim()) return;
                    setMobileOpen(false);
                    router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
                  }}
                  className="relative flex items-center"
                >
                  <Search className="absolute left-3 h-4 w-4 text-black/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search perfumes, brands..."
                    className="w-full rounded-xl border border-cream-dark bg-white pl-9 pr-4 py-2.5 text-xs text-black focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </form>
              </div>

              {/* Links List */}
              <nav className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-black/40 px-2 mb-1.5">
                    Shop Categories
                  </p>
                  <div className="space-y-1">
                    {productTypes.map((pt) => (
                      <Link
                        key={pt.href}
                        href={pt.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white text-sm font-medium text-black transition-colors"
                      >
                        <span>{pt.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-black/30" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="border-t border-cream-dark/60 pt-3">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-black/40 px-2 mb-1.5">
                    Brands & Bundles
                  </p>
                  <div className="space-y-1">
                    <Link
                      href="/brands/potion"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-gold/15 text-sm font-bold text-brown border border-gold/30"
                    >
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-gold" />
                        POTION House Line
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-brown" />
                    </Link>

                    <Link
                      href="/brands"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white text-sm font-medium text-black transition-colors"
                    >
                      <span>Original Partner Brands</span>
                      <ArrowRight className="h-3.5 w-3.5 text-black/30" />
                    </Link>

                    <Link
                      href="/bundles"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white text-sm font-medium text-black transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <span>Bundles</span>
                        <span className="rounded-full bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-brown">
                          Save up to 30%
                        </span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-black/30" />
                    </Link>
                  </div>
                </div>

                <div className="border-t border-cream-dark/60 pt-3">
                  <div className="space-y-1">
                    <Link
                      href="/about"
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-2 rounded-xl text-xs font-semibold text-black/70 hover:bg-white"
                    >
                      About POTION
                    </Link>
                    <Link
                      href="/order-status"
                      onClick={() => setMobileOpen(false)}
                      className="block px-3 py-2 rounded-xl text-xs font-semibold text-black/70 hover:bg-white"
                    >
                      Track Your Order
                    </Link>
                  </div>
                </div>
              </nav>

              <div className="border-t border-cream-dark p-4 bg-white flex items-center justify-between gap-2">
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-cream-dark text-xs font-semibold text-black/80 hover:bg-cream"
                >
                  <Heart className="h-4 w-4" /> Wishlist
                </Link>
                <Link
                  href="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-brown text-white text-xs font-semibold hover:bg-brown-light"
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
