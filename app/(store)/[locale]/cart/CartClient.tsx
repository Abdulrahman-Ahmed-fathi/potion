"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import { Minus, Plus, Trash2, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { SafeImage } from "@/components/store/SafeImage";
import { useCartStore } from "@/lib/cart";
import { syncCartWithServer, notifyCartSync } from "@/lib/cart-sync";
import { formatPrice } from "@/lib/utils";
import { PolicyNote } from "@/components/store/PolicyNote";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function CartPage() {
  const locale = useLocale();
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();
  const [validated, setValidated] = useState(false);
  const [expandedBundles, setExpandedBundles] = useState<Record<string, boolean>>({});

  const toggleExpand = (key: string) => {
    setExpandedBundles((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  useEffect(() => {
    // Reconcile the locally stored cart with the live catalogue (removed
    // sizes, stock, price changes). Never throws, so the page can't be left
    // on the loading skeleton if the request fails.
    syncCartWithServer()
      .then(notifyCartSync)
      .finally(() => setValidated(true));
  }, []);

  const subtotal = getSubtotal();

  if (!validated) {
    return (
      <div className="mx-auto max-w-container px-4 py-12 lg:px-8">
        <div className="mb-8 h-8 w-48 skeleton" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-32 skeleton" />
            ))}
          </div>
          <div className="h-64 skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-container px-4 py-12 lg:px-8">
      <h1 className="mb-12 font-sans font-bold text-4xl md:text-5xl">{t("yourCart")}</h1>

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-black/60">{t("emptyCartMessage")}</p>
          <Button className="mt-6" asChild>
            <Link href="/products">{t("browseProducts")}</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <AnimatePresence>
              {items.map((item) => {
                const itemKey = `${item.productId}-${item.variantId}`;
                const isExpanded = Boolean(expandedBundles[itemKey]);

                return (
                  <motion.div
                    key={itemKey}
                    layout
                    exit={{ opacity: 0, x: -50 }}
                    className="flex flex-col border-b border-line pb-6"
                  >
                    <div className="flex gap-6">
                      <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-blush">
                        <SafeImage
                          src={item.imageUrl}
                          alt={localized(item, "name", locale)}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between">
                            <Link
                              href={`/products/${item.slug}`}
                              className="font-body text-xl hover:text-primary font-semibold"
                            >
                              {localized(item, "name", locale)}
                            </Link>
                            <button
                              onClick={() => removeItem(item.productId, item.variantId)}
                              className="text-muted hover:text-red-600 transition-colors p-1"
                              aria-label={locale === "ar" ? "إزالة المنتج" : "Remove item"}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          {item.isBundle ? (
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary uppercase">
                                <Sparkles className="h-3 w-3 text-primary" />
                                Bundle
                              </span>
                              {item.savingsAmount && item.savingsAmount > 0 && (
                                <span className="text-xs font-medium text-green-700">
                                  Save {formatPrice(item.savingsAmount * item.quantity)} ({item.savingsPercent}%)
                                </span>
                              )}
                            </div>
                          ) : (
                            item.size && <p className="text-xs text-muted">Size: {item.size}</p>
                          )}

                          <div className="mt-1 flex items-baseline gap-2">
                            <p className="text-lg font-bold text-primary">{formatPrice(item.price * item.quantity)}</p>
                            {item.isBundle && item.regularTotal && item.regularTotal > item.price && (
                              <p className="text-xs text-muted line-through">
                                {formatPrice(item.regularTotal * item.quantity)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center rounded-lg border border-line bg-white">
                            <button
                              className="flex h-9 w-9 items-center justify-center hover:bg-canvas/50"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity - 1)
                              }
                              aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                            <button
                              className="flex h-9 w-9 items-center justify-center hover:bg-canvas/50"
                              onClick={() =>
                                updateQuantity(item.productId, item.variantId, item.quantity + 1)
                              }
                              aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {item.isBundle && item.components && item.components.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(itemKey)}
                              className="flex items-center gap-1.5 text-xs font-medium text-black/70 hover:text-primary transition-colors"
                            >
                              <span>{item.components.length} components included</span>
                              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Expandable bundle components */}
                    {item.isBundle && isExpanded && item.components && (
                      <div className="mt-4 rounded-xl border border-line/30 bg-primary/5 p-3.5 text-xs space-y-2">
                        <p className="font-bold text-primary uppercase tracking-wider text-[11px]">
                          Bundle Component Breakdown:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {item.components.map((c, cIdx) => (
                            <div key={cIdx} className="flex justify-between ps-2.5 border-s-2 border-line text-[11px] bg-white/60 p-1.5 rounded">
                              <span className="text-black/80 font-medium">
                                {c.quantity * item.quantity}× {c.productName}
                                {c.variantSize ? ` (${c.variantSize})` : ""}
                              </span>
                              <span className="font-mono text-black/60">
                                {formatPrice(c.effectivePrice)} ea
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          <div>
            <Card className="sticky top-24 rounded-2xl shadow-luxury-sm">
              <CardContent className="p-6">
                <h2 className="font-body text-xl">{t("orderSummary")}</h2>
                <div className="mt-4 flex justify-between border-t border-line pt-4 font-body text-xl">
                  <span>{t("subtotal")}</span>
                  <span className="text-primary">{formatPrice(subtotal)}</span>
                </div>
                <PolicyNote className="mt-4" />
                <Button className="mt-6 w-full" asChild>
                  <Link href="/checkout">{t("proceedCheckout")}</Link>
                </Button>
                <Button variant="outline" className="mt-3 w-full" asChild>
                  <Link href="/products">{t("continueShopping")}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
