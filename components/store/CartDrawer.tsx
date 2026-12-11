"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { localized } from "@/lib/i18n-content";
import { storeCopy } from "@/lib/store-copy";
import { Link } from "@/i18n/routing";
import { SafeImage } from "@/components/store/SafeImage";
import { motion, AnimatePresence } from "framer-motion";
import { X, Minus, Plus, Trash2, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { useCartStore } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";
import { PolicyNote } from "@/components/store/PolicyNote";
import { Button } from "@/components/ui/button";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const locale = useLocale();
  const t = (key: Parameters<typeof storeCopy>[1]) => storeCopy(locale, key);
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();
  const [expandedBundles, setExpandedBundles] = useState<Record<string, boolean>>({});

  const toggleExpand = (key: string) => {
    setExpandedBundles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const subtotal = getSubtotal();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: locale === "ar" ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: locale === "ar" ? "-100%" : "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed end-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-canvas shadow-luxury"
            role="dialog"
            aria-label={t("yourCart")}
          >
            <div className="flex items-center justify-between border-b border-line p-6">
              <h2 className="font-sans font-bold text-2xl">{t("yourCart")}</h2>
              <button type="button" onClick={onClose} aria-label={t("close")} className="p-2.5 -mr-2 text-black/60 hover:text-black rounded-full hover:bg-blush/50 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {items.length === 0 ? (
                <p className="text-center text-black/60">{t("emptyCart")}</p>
              ) : (
                <ul className="space-y-6">
                  {items.map((item) => {
                    const itemKey = `${item.productId}-${item.variantId}`;
                    const isExpanded = Boolean(expandedBundles[itemKey]);

                    return (
                      <li key={itemKey} className="flex flex-col border-b border-line/60 pb-5 last:border-0 last:pb-0">
                        <div className="flex gap-4">
                          <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-blush">
                            <SafeImage
                              src={item.imageUrl}
                              alt={localized(item, "name", locale)}
                              fill
                              className="object-cover"
                              sizes="64px"
                            />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between gap-1">
                              <div>
                                <h3 className="font-body text-base font-semibold leading-tight">{localized(item, "name", locale)}</h3>
                                {item.isBundle ? (
                                  <span className="mt-1 inline-flex items-center gap-1 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary uppercase">
                                    <Sparkles className="h-2.5 w-2.5 text-primary" />
                                    Bundle
                                  </span>
                                ) : (
                                  item.size && <p className="text-xs text-muted">Size: {item.size}</p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.productId, item.variantId)}
                                className="text-muted hover:text-red-600 transition-colors p-1"
                                aria-label={locale === "ar" ? "إزالة المنتج" : "Remove item"}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-1 flex items-baseline gap-2">
                              <span className="text-sm font-semibold text-primary">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                              {item.isBundle && item.regularTotal && item.regularTotal > item.price && (
                                <span className="text-xs text-muted line-through">
                                  {formatPrice(item.regularTotal * item.quantity)}
                                </span>
                              )}
                            </div>

                            {item.isBundle && item.savingsAmount && item.savingsAmount > 0 ? (
                              <p className="text-[11px] font-medium text-green-700">
                                Save {formatPrice(item.savingsAmount * item.quantity)} ({item.savingsPercent}%)
                              </p>
                            ) : null}

                            <div className="mt-2.5 flex items-center justify-between">
                              <div dir="ltr" className="flex items-center rounded border border-line bg-white">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                                  className="flex h-8 w-8 items-center justify-center hover:bg-canvas/50"
                                  aria-label={locale === "ar" ? "تقليل الكمية" : "Decrease quantity"}
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                                  className="flex h-8 w-8 items-center justify-center hover:bg-canvas/50"
                                  aria-label={locale === "ar" ? "زيادة الكمية" : "Increase quantity"}
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>

                              {item.isBundle && item.components && item.components.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(itemKey)}
                                  className="flex items-center gap-1 text-[11px] font-medium text-black/70 hover:text-primary transition-colors"
                                >
                                  <span>{item.components.length} items</span>
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Expandable bundle components list */}
                        {item.isBundle && isExpanded && item.components && (
                          <div className="mt-3 rounded-lg border border-line/30 bg-primary/5 p-2.5 text-xs space-y-1.5 animate-in fade-in-50 duration-200">
                            <p className="text-[11px] font-bold text-primary uppercase tracking-wider">
                              Included in this bundle:
                            </p>
                            {item.components.map((c, cIdx) => (
                              <div key={cIdx} className="flex justify-between ps-2 border-l-2 border-line text-[11px]">
                                <span className="text-black/80">
                                  {c.quantity * item.quantity}× {c.productName}
                                  {c.variantSize ? ` (${c.variantSize})` : ""}
                                </span>
                                <span className="font-mono text-black/60">
                                  {formatPrice(c.effectivePrice)} ea
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-line p-6">
                <div className="mb-3 flex justify-between border-t border-line pt-4">
                  <span className="text-sm uppercase tracking-wider font-semibold">{t("subtotal")}</span>
                  <span className="font-body text-xl text-primary">{formatPrice(subtotal)}</span>
                </div>
                <PolicyNote className="mb-6" />
                <div className="flex flex-col gap-3">
                  <Button variant="outline" onClick={onClose} asChild>
                    <Link href="/products">{t("continueShopping")}</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/cart" onClick={onClose}>{t("proceedToCart")}</Link>
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
