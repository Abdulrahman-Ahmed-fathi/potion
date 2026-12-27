"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, Link } from "@/i18n/routing";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import {
  ShieldCheck,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Package,
  RotateCcw,
  Sparkles,
  Lock,
} from "lucide-react";
import { useCartStore } from "@/lib/cart";
import { syncCartWithServer, notifyCartSync } from "@/lib/cart-sync";
import { useLocale, useTranslations } from "next-intl";
import { getGovernorateLabel, localized } from "@/lib/i18n-content";
import { checkoutSchema, EGYPTIAN_GOVERNORATES, type CheckoutFormData } from "@/lib/validations";
import { formatPrice } from "@/lib/utils";
import { formatDeliveryRange, type PublicShippingRate } from "@/lib/shipping-types";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const LOCAL_STORAGE_KEY = "potion_checkout_customer";

function normalizeArabicDigits(input: string): string {
  // Accept Arabic-Indic input while keeping stored and displayed phone digits Western.
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });
}

function normalizeEgyptianPhone(input: string): string {
  let val = normalizeArabicDigits(input).replace(/[^\d+]/g, "");
  if (val.startsWith("+20")) val = "0" + val.slice(3);
  else if (val.startsWith("20")) val = "0" + val.slice(2);
  else if (val.startsWith("0020")) val = "0" + val.slice(4);
  return val;
}

function newIdempotencyKey(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export default function CheckoutPage() {
  const locale = useLocale();
  const tCart = useTranslations("store.cart");
  const tCheckout = useTranslations("store.checkout");
  const t = useTranslations("store.copy");
  const tErr = useTranslations("store.validationErrors");
  const tApi = useTranslations("store.apiErrors");
  const translateApiError = (code?: string, extra?: { minutes?: number }) => {
    if (!code || !/^[A-Z0-9_]+$/.test(code)) return tApi("UNKNOWN_ERROR");
    if (code === "ORDER_RATE_LIMITED") {
      return tApi("ORDER_RATE_LIMITED", { minutes: extra?.minutes ?? 1 });
    }
    return tApi(code as Parameters<typeof tApi>[0]);
  };
  const translateFieldError = (key?: string) => {
    if (!key) return "";
    return tErr(key as Parameters<typeof tErr>[0]);
  };
  const router = useRouter();
  const { items, getSubtotal, clearCart } = useCartStore();
  const hydrated = useHydrated();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [hasRememberedDetails, setHasRememberedDetails] = useState(false);

  const idempotencyKey = useRef(newIdempotencyKey());

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setFocus,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    mode: "onBlur",
  });

  const formData = watch();
  const subtotal = getSubtotal();

  // Shipping rates per governorate
  const [rates, setRates] = useState<PublicShippingRate[]>([]);
  const loadRates = useCallback(async (): Promise<PublicShippingRate[]> => {
    try {
      const res = await fetch("/api/shipping-rates", { cache: "no-store" });
      const data: unknown = await res.json();
      const list = Array.isArray(data) ? (data as PublicShippingRate[]) : [];
      setRates(list);
      return list;
    } catch {
      return rates;
    }
  }, [rates]);

  useEffect(() => {
    void loadRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore remembered details from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          if (parsed.firstName) setValue("firstName", parsed.firstName);
          if (parsed.lastName) setValue("lastName", parsed.lastName);
          if (parsed.email) setValue("email", parsed.email);
          if (parsed.phone) setValue("phone", parsed.phone);
          if (parsed.governorate) setValue("governorate", parsed.governorate);
          if (parsed.city) setValue("city", parsed.city);
          if (parsed.address) setValue("address", parsed.address);
          setHasRememberedDetails(true);
        }
      }
    } catch {
      // localStorage unavailable / sandboxed
    }
  }, [setValue]);

  const clearRememberedDetails = () => {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // ignore
    }
    setValue("firstName", "");
    setValue("lastName", "");
    setValue("email", "");
    setValue("phone", "");
    setValue("governorate", "");
    setValue("city", "");
    setValue("address", "");
    setValue("notes", "");
    setHasRememberedDetails(false);
    toast.success(tCheckout("savedCleared"));
  };

  const selectedRateRow = formData.governorate
    ? rates.find((r) => r.governorate === formData.governorate) ?? null
    : null;
  const selectedGovRate = selectedRateRow?.fee ?? null;
  const deliveryEstimate = formatDeliveryRange(
    selectedRateRow?.minDays,
    selectedRateRow?.maxDays
  );
  const isGovernorateUnavailable =
    Boolean(formData.governorate) && rates.length > 0 && !selectedRateRow;

  const total = Math.round((subtotal + (selectedGovRate ?? 0)) * 100) / 100;

  // Cart re-sync on mount
  useEffect(() => {
    syncCartWithServer().then(notifyCartSync);
  }, []);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-container px-4 py-12 lg:px-8">
        <div className="mb-8 h-8 w-48 rounded-xl bg-blush/30 animate-pulse" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="h-96 rounded-2xl bg-blush/20 animate-pulse lg:col-span-2" />
          <div className="h-96 rounded-2xl bg-blush/20 animate-pulse" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-container px-4 py-20 text-center lg:px-8">
        <Package className="mx-auto h-16 w-16 text-muted/40 mb-4" />
        <h1 className="font-sans font-bold text-3xl text-ink">{t("emptyCart")}</h1>
        <p className="mt-2 text-sm text-muted">{tCart("addBeforeCheckout")}</p>
        <Button className="mt-6 rounded-xl bg-primary text-white hover:bg-primary-hover" asChild>
          <Link href="/products">{t("browseProducts")}</Link>
        </Button>
      </div>
    );
  }

  const onSubmit = async (data: CheckoutFormData) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          locale: locale === "ar" ? "ar" : "en",
          expectedShippingFee: selectedGovRate,
          idempotencyKey: idempotencyKey.current,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.status === 409 && (result.code === "SHIPPING_FEE_CHANGED" || result.error === "SHIPPING_FEE_CHANGED")) {
        await loadRates();
        const msg = translateApiError("SHIPPING_FEE_CHANGED");
        setErrorMessage(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      if (res.status === 409) {
        const sync = await syncCartWithServer();
        if (sync.messages.length > 0 || sync.failed) {
          notifyCartSync(sync);
        } else {
          const msg = translateApiError(result.error || "ITEMS_UNAVAILABLE");
          setErrorMessage(msg);
          toast.error(msg);
        }
        setLoading(false);
        return;
      }

      if (res.status === 503) {
        // Safe retry with same idempotency key
        const msg = translateApiError(result.error || "SERVER_BUSY");
        setErrorMessage(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const msg = translateApiError(result.error || "INVALID_ORDER_DATA", {
          minutes: typeof result.retryAfterMinutes === "number" ? result.retryAfterMinutes : 1,
        });
        setErrorMessage(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }

      // Save customer details to localStorage for next time (excluding notes)
      try {
        localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify({
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phone,
            governorate: data.governorate,
            city: data.city,
            address: data.address,
          })
        );
      } catch {
        // ignore
      }

      // Clear cart once after confirmed creation
      clearCart();

      const receiptToken = result.receiptToken || "";
      const tokenParam = receiptToken ? `&t=${encodeURIComponent(receiptToken)}` : "";
      router.push(`/order-success?order=${encodeURIComponent(result.orderNumber)}${tokenParam}`);
    } catch {
      const msg = translateApiError("NETWORK_ERROR");
      setErrorMessage(msg);
      toast.error(msg);
      setLoading(false);
    }
  };

  const onError = () => {
    // Focus first invalid input
    if (errors.firstName) setFocus("firstName");
    else if (errors.lastName) setFocus("lastName");
    else if (errors.email) setFocus("email");
    else if (errors.phone) setFocus("phone");
    else if (errors.governorate) setFocus("governorate");
    else if (errors.city) setFocus("city");
    else if (errors.address) setFocus("address");
  };

  return (
    <div className="mx-auto max-w-container px-4 py-8 lg:px-8 lg:py-12">
      <div className="mb-8">
        <h1 className="font-sans font-bold text-3xl md:text-4xl text-ink">{t("checkoutTitle")}</h1>
        <p className="mt-1 text-sm text-muted">{t("completeDetails")}</p>
      </div>

      {/* Mobile Collapsible Order Summary (<1024px) */}
      <div className="mb-6 rounded-2xl border border-line bg-surface p-4 lg:hidden shadow-luxury-sm">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
          className="flex w-full items-center justify-between text-sm font-semibold text-ink"
        >
          <span className="flex items-center gap-2">
            <span>{t("orderSummary")} ({items.length})</span>
            {mobileSummaryOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
          <span className="font-bold text-primary">{formatPrice(total)}</span>
        </button>

        {mobileSummaryOpen && (
          <div className="mt-4 space-y-3 pt-3 border-t border-line/60">
            {items.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="truncate max-w-[200px]">
                  {i.quantity}× {localized(i, "name", locale)} {i.size && `(${i.size})`}
                </span>
                <span className="font-semibold text-ink">{formatPrice(i.price * i.quantity)}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-line/40 flex justify-between text-xs text-muted">
              <span>{t("subtotal")}:</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span>{t("delivery")}:</span>
              <span>{selectedGovRate !== null ? formatPrice(selectedGovRate) : t("selectDeliveryArea")}</span>
            </div>
          </div>
        )}
      </div>

      {/* Main 2-column layout */}
      <form onSubmit={handleSubmit(onSubmit, onError)}>
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left Column: 3 Form Sections (Contact, Delivery, Payment) */}
          <div className="space-y-6 lg:col-span-2">
            {/* Section 1: Contact Details */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">
                    1
                  </span>
                  <h2 className="text-base">{t("contactInformation")}</h2>
                </div>
                {hasRememberedDetails && (
                  <button
                    type="button"
                    onClick={clearRememberedDetails}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" />
                    {t("notYouClear")}
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="firstName" className="text-xs font-semibold text-ink">
                    {t("firstName")} *
                  </Label>
                  <Input
                    id="firstName"
                    {...register("firstName")}
                    placeholder={t("firstNameExample")}
                    dir={locale === "ar" ? "rtl" : "ltr"}
                    className={cn("mt-1 rounded-xl border-line", errors.firstName && "border-red-500")}
                  />
                  {errors.firstName && (
                    <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.firstName.message)}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-xs font-semibold text-ink">
                    {t("lastName")} *
                  </Label>
                  <Input
                    id="lastName"
                    {...register("lastName")}
                    placeholder={t("lastNameExample")}
                    dir={locale === "ar" ? "rtl" : "ltr"}
                    className={cn("mt-1 rounded-xl border-line", errors.lastName && "border-red-500")}
                  />
                  {errors.lastName && (
                    <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.lastName.message)}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="phone" className="text-xs font-semibold text-ink">
                    {t("mobilePhone")} *
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    dir="ltr"
                    inputMode="numeric"
                    placeholder="01012345678"
                    {...register("phone", {
                      onChange: (e) => {
                        const clean = normalizeEgyptianPhone(e.target.value);
                        setValue("phone", clean);
                      },
                    })}
                    className={cn("mt-1 rounded-xl border-line font-mono", errors.phone && "border-red-500")}
                  />
                  <p className="mt-1 text-muted text-caption">{t("callConfirm")}</p>
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.phone.message)}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email" className="text-xs font-semibold text-ink">
                    {t("emailAddress")} *
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    dir="ltr"
                    placeholder={t("emailExample")}
                    {...register("email")}
                    className={cn("mt-1 rounded-xl border-line", errors.email && "border-red-500")}
                  />
                  <p className="mt-1 text-muted text-caption">{t("receiptStatus")}</p>
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.email.message)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2: Delivery Details */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
              <div className="flex items-center gap-2 font-bold text-ink border-b border-line pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">
                  2
                </span>
                <h2 className="text-base">{t("deliveryAddress")}</h2>
              </div>

              {/* Governorate Selection FIRST so delivery fee is immediate */}
              <div>
                <Label htmlFor="governorate" className="text-xs font-semibold text-ink">
                  {t("governorate")} *
                </Label>
                <Select
                  value={formData.governorate || ""}
                  onValueChange={(val) => setValue("governorate", val, { shouldValidate: true })}
                >
                  <SelectTrigger
                    id="governorate"
                    className={cn("mt-1 rounded-xl border-line bg-surface", errors.governorate && "border-red-500")}
                  >
                    <SelectValue placeholder={t("selectGovernorate")} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 rounded-xl border-line bg-surface">
                    {EGYPTIAN_GOVERNORATES.map((gov) => {
                      const rate = rates.find((r) => r.governorate === gov);
                      return (
                        <SelectItem key={gov} value={gov}>
                          {getGovernorateLabel(gov, locale)} {rate ? `(${formatPrice(rate.fee)})` : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {selectedGovRate !== null && (
                    <p className="mt-1 text-xs font-medium text-primary">
                    ✓ {tCheckout("deliveryFeeFor", { governorate: getGovernorateLabel(formData.governorate, locale) })} {formatPrice(selectedGovRate)}
                    {deliveryEstimate ? ` · ${deliveryEstimate}` : ""}
                  </p>
                )}
                {isGovernorateUnavailable && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    {t("deliveryUnavailable")} {getGovernorateLabel(formData.governorate, locale)}.
                  </p>
                )}
                {errors.governorate && (
                  <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.governorate.message)}</p>
                )}
              </div>

              <div>
                <Label htmlFor="city" className="text-xs font-semibold text-ink">
                  {t("cityArea")} *
                </Label>
                <Input
                  id="city"
                  {...register("city")}
                  placeholder={t("cityExample")}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  className={cn("mt-1 rounded-xl border-line", errors.city && "border-red-500")}
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.city.message)}</p>
                )}
              </div>

              <div>
                <Label htmlFor="address" className="text-xs font-semibold text-ink">
                  {t("streetAddress")} *
                </Label>
                <Textarea
                  id="address"
                  {...register("address")}
                  placeholder={t("addressExample")}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  rows={2}
                  className={cn("mt-1 rounded-xl border-line resize-none", errors.address && "border-red-500")}
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-red-600">{translateFieldError(errors.address.message)}</p>
                )}
              </div>

              <div>
                <Label htmlFor="notes" className="text-xs font-semibold text-ink">
                  {t("deliveryNotes")}
                </Label>
                <Input
                  id="notes"
                  {...register("notes")}
                  placeholder={t("notesExample")}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  className="mt-1 rounded-xl border-line"
                />
              </div>
            </div>

            {/* Section 3: Payment Method */}
            <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
              <div className="flex items-center gap-2 font-bold text-ink border-b border-line pb-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white">
                  3
                </span>
                <h2 className="text-base">{t("paymentMethod")}</h2>
              </div>

              {/* Cash On Delivery Card */}
              <div className="rounded-2xl border-2 border-primary bg-blush/20 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                      <DollarSign className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-sans font-bold text-sm text-ink">{t("cod")}</h3>
                      <p className="text-xs text-muted">{t("payOnReceive")}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-primary px-2.5 py-1 font-bold text-white text-eyebrow">
                    {t("selected")}
                  </span>
                </div>
                <p className="text-xs text-ink/80 pt-2 border-t border-primary/20">
                  Please prepare the exact amount of <strong className="text-primary">{formatPrice(total)}</strong> in cash for the courier.
                </p>
              </div>
            </div>

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
                  <p className="font-semibold">{t("unableOrder")}</p>
                  <p className="mt-0.5">{errorMessage}</p>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Order Summary (Desktop) */}
          <div className="space-y-6">
            <div className="sticky top-20 rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-5">
              <h2 className="font-sans font-bold text-base text-ink border-b border-line pb-3">
                {t("orderSummary")}
              </h2>

              {/* Items List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-line/60 space-y-2 pe-1">
                {items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-line bg-canvas shrink-0">
                        {item.imageUrl ? (
                          <Image src={item.imageUrl} alt={localized(item, "name", locale)} fill sizes="40px" className="object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted">
                            <Package className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-ink truncate max-w-[150px]">{localized(item, "name", locale)}</p>
                        <p className="text-muted">
                          {item.quantity} × {formatPrice(item.price)}
                          {item.size && ` (${item.size})`}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-ink">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-2 text-xs border-t border-line pt-3">
                <div className="flex justify-between text-muted">
                  <span>{t("subtotal")}:</span>
                  <span className="font-semibold text-ink">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>{t("deliveryFee")}:</span>
                  <span className={cn("font-semibold", selectedGovRate !== null ? "text-ink" : "text-primary")}>
                    {selectedGovRate !== null ? formatPrice(selectedGovRate) : t("selectDeliveryArea")}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-ink pt-2 border-t border-line/60">
                  <span>{t("totalDue")}:</span>
                  <span className="text-primary text-base">{formatPrice(total)}</span>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-primary text-white hover:bg-primary-hover font-semibold text-sm shadow-luxury"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    {t("placingOrder")}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    {t("placeOrder")}
                  </span>
                )}
              </Button>

              {/* Trust Row */}
              <div className="space-y-2 pt-2 border-t border-line/40 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
                  <ShieldCheck className="h-4 w-4 text-green-600" />
                  <span>{t("payWhenArrives")}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span>{t("authenticProducts")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Sticky Bottom Place Order Bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md p-3 lg:hidden shadow-luxury">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-muted block text-eyebrow">{t("total")}</span>
              <span className="text-base font-bold text-primary">{formatPrice(total)}</span>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 h-11 rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-semibold"
            >
              {loading ? t("placingOrder") : t("placeOrderShort")}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
