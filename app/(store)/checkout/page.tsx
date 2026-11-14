"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useCartStore } from "@/lib/cart";
import { syncCartWithServer, notifyCartSync } from "@/lib/cart-sync";
import { checkoutSchema, EGYPTIAN_GOVERNORATES, type CheckoutFormData } from "@/lib/validations";
import { formatPrice } from "@/lib/utils";
import { PolicyNote } from "@/components/store/PolicyNote";
import { SHIPPING_PENDING_LABEL } from "@/lib/store-policy";
import type { PublicShippingRate } from "@/lib/shipping-types";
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
import { Card, CardContent } from "@/components/ui/card";

function newIdempotencyKey(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // fall through (insecure context)
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getSubtotal, clearCart } = useCartStore();
  const hydrated = useHydrated();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  // One key per checkout: a double click or a retry after a network drop
  // returns the same order instead of creating a duplicate.
  const idempotencyKey = useRef(newIdempotencyKey());

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema) as never,
  });

  const formData = watch();
  const subtotal = getSubtotal();

  // Delivery fee per governorate, set by the store owner in the admin.
  const [rates, setRates] = useState<PublicShippingRate[]>([]);
  const loadRates = async (): Promise<PublicShippingRate[]> => {
    try {
      const res = await fetch("/api/shipping-rates", { cache: "no-store" });
      const data: unknown = await res.json();
      const list = Array.isArray(data) ? (data as PublicShippingRate[]) : [];
      setRates(list);
      return list;
    } catch {
      return rates; // checkout still works: fee is then confirmed after the order
    }
  };
  useEffect(() => {
    void loadRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shippingFee: number | null = formData.governorate
    ? (rates.find((r) => r.governorate === formData.governorate)?.fee ?? null)
    : null;
  const total = Math.round((subtotal + (shippingFee ?? 0)) * 100) / 100;

  // A cart restored from localStorage may be days old: re-check it against the
  // live catalogue as soon as checkout opens.
  useEffect(() => {
    syncCartWithServer().then(notifyCartSync);
  }, []);

  // The cart lives in localStorage: until the client has hydrated, "empty"
  // would only mean "not read yet" (and would flash on every page load).
  if (!hydrated) {
    return (
      <div className="mx-auto max-w-container px-4 py-12 lg:px-8">
        <div className="mb-8 h-8 w-48 skeleton" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="h-64 skeleton lg:col-span-2" />
          <div className="h-64 skeleton" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-container px-4 py-20 text-center lg:px-8">
        <p>Your cart is empty.</p>
        <Button className="mt-4" asChild>
          <Link href="/products">Browse Products</Link>
        </Button>
      </div>
    );
  }

  const onSubmit = async (data: CheckoutFormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          expectedShippingFee: shippingFee,
          idempotencyKey: idempotencyKey.current,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.status === 409 && result.code === "SHIPPING_FEE_CHANGED") {
        // The store changed the delivery price while the customer was checking out.
        await loadRates();
        toast.error(result.error || "The delivery fee changed. Please review the total and confirm again.");
        setLoading(false);
        return;
      }

      if (res.status === 409) {
        // Stock/availability changed since the cart was filled. Re-sync the
        // cart so unavailable lines are removed and quantities corrected, and
        // tell the customer exactly what changed instead of a generic error.
        const sync = await syncCartWithServer();
        if (sync.messages.length > 0 || sync.failed) {
          notifyCartSync(sync);
        } else {
          toast.error(
            result.error || "Some items in your cart changed. Please review your cart and try again."
          );
        }
        setLoading(false);
        return;
      }

      if (!res.ok) {
        toast.error(result.error || "Failed to place order.");
        setLoading(false);
        return;
      }

      clearCart();
      idempotencyKey.current = newIdempotencyKey();
      sessionStorage.setItem(
        "lastOrder",
        JSON.stringify({
          orderNumber: result.orderNumber,
          firstName: data.firstName,
          phone: data.phone,
          total: result.total,
          shippingFee: result.shippingFee ?? null,
        })
      );
      router.push(`/order-success?order=${result.orderNumber}`);
    } catch {
      toast.error("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const goToStep2 = async () => {
    const valid = await trigger(["firstName", "lastName", "email", "phone"]);
    if (valid) setStep(2);
    else toast.error("Please fill in all required fields.");
  };

  const goToStep3 = async () => {
    if (!formData.governorate) {
      toast.error("Please select a governorate.");
      return;
    }
    const valid = await trigger(["address", "city", "governorate"]);
    if (valid) setStep(3);
    else toast.error("Please fill in all required fields.");
  };

  const steps = [
    { num: 1, label: "Personal Info" },
    { num: 2, label: "Delivery" },
    { num: 3, label: "Review" },
  ];

  return (
    <div className="mx-auto max-w-container px-4 py-12 lg:px-8">
      <h1 className="mb-8 font-display text-4xl md:text-5xl">Checkout</h1>

      <div className="mb-8 flex gap-2 sm:gap-4">
        {steps.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => s.num < step && setStep(s.num)}
            className={`flex-1 border-b-2 pb-2 text-xs sm:text-sm uppercase tracking-wider transition-colors truncate ${
              step >= s.num ? "border-brown text-brown font-medium" : "border-cream-dark text-black/40"
            }`}
          >
            <span className="inline sm:hidden">{s.num}. </span>
            {s.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          // Pressing Enter in a field (e.g. City) submits the form natively.
          // Only the final "Place order" step may submit; earlier steps just advance.
          if (step === 1) {
            e.preventDefault();
            void goToStep2();
            return;
          }
          if (step === 2) {
            e.preventDefault();
            void goToStep3();
            return;
          }
          void handleSubmit(onSubmit)(e);
        }}
      >
        <div className="grid gap-8 lg:gap-12 lg:grid-cols-3">
          <div className="order-2 lg:order-1 space-y-6 lg:col-span-2">
            {step === 1 && (
              <div className="space-y-4 rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="firstName">First Name *</Label>
                    <Input id="firstName" {...register("firstName")} className="mt-1" />
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-red-600">{errors.firstName.message}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name *</Label>
                    <Input id="lastName" {...register("lastName")} className="mt-1" />
                    {errors.lastName && (
                      <p className="mt-1 text-xs text-red-600">{errors.lastName.message}</p>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" {...register("email")} className="mt-1" />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" {...register("phone")} placeholder="01012345678" className="mt-1" />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                  )}
                </div>
                <Button type="button" onClick={goToStep2}>
                  Continue to Delivery
                </Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
                <div>
                  <Label htmlFor="address">Address *</Label>
                  <Textarea id="address" {...register("address")} className="mt-1" />
                  {errors.address && (
                    <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input id="city" {...register("city")} className="mt-1" />
                  {errors.city && (
                    <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>
                  )}
                </div>
                <div>
                  <Label>Governorate *</Label>
                  <Select
                    value={formData.governorate || ""}
                    onValueChange={(v) => setValue("governorate", v, { shouldValidate: true })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select Governorate" />
                    </SelectTrigger>
                    <SelectContent>
                      {EGYPTIAN_GOVERNORATES.map((g) => {
                        const fee = rates.find((r) => r.governorate === g)?.fee;
                        return (
                          <SelectItem key={g} value={g}>
                            {g}
                            {fee !== undefined ? ` — ${formatPrice(fee)} delivery` : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {errors.governorate && (
                    <p className="mt-1 text-xs text-red-600">{errors.governorate.message}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="notes">Order Notes</Label>
                  <Textarea id="notes" {...register("notes")} className="mt-1" />
                </div>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    Back
                  </Button>
                  <Button type="button" onClick={goToStep3}>
                    Review Order
                  </Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
                  <h3 className="font-body text-lg">Personal Information</h3>
                  <p className="mt-2 text-sm text-black/70">
                    {formData.firstName} {formData.lastName}<br />
                    {formData.email}<br />
                    {formData.phone}
                  </p>
                </div>
                <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
                  <h3 className="font-body text-lg">Delivery</h3>
                  <p className="mt-2 text-sm text-black/70">
                    {formData.address}<br />
                    {formData.city}, {formData.governorate}
                    {formData.notes && <><br />Notes: {formData.notes}</>}
                  </p>
                </div>
                <div className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm">
                  <h3 className="font-body text-lg">Items</h3>
                  <ul className="mt-2 space-y-3 text-sm">
                    {items.map((item) => (
                      <li key={`${item.productId}-${item.variantId}`} className="border-b border-cream-dark/50 pb-2.5 last:border-0 last:pb-0">
                        <div className="flex justify-between">
                          <span>
                            {item.name}
                            {item.size && ` (${item.size})`} × {item.quantity}
                            {item.isBundle && (
                              <span className="ml-2 rounded-full bg-gold/20 px-1.5 py-0.5 text-[10px] font-bold text-brown uppercase">
                                Bundle
                              </span>
                            )}
                          </span>
                          <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                        </div>
                        {item.isBundle && item.components && item.components.length > 0 && (
                          <div className="mt-1.5 rounded-lg bg-cream/40 p-2 text-xs text-black/70 space-y-0.5">
                            {item.components.map((c, cIdx) => (
                              <div key={cIdx} className="flex justify-between pl-2 border-l border-gold/40 text-[11px]">
                                <span>
                                  {c.quantity * item.quantity}× {c.productName}
                                  {c.variantSize ? ` (${c.variantSize})` : ""}
                                </span>
                                <span className="font-mono text-black/60">
                                  {formatPrice(c.effectivePrice)} ea
                                </span>
                              </div>
                            ))}
                            {item.savingsAmount && item.savingsAmount > 0 && (
                              <div className="text-[11px] text-green-700 font-medium pt-0.5">
                                Save {formatPrice(item.savingsAmount * item.quantity)} ({item.savingsPercent}%)
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Placing Order..." : "Place Order"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="order-1 lg:order-2">
            <Card className="rounded-2xl shadow-luxury-sm lg:sticky lg:top-24">
              <CardContent className="p-6">
                <h2 className="font-body text-xl">Order Summary</h2>
                <ul className="mt-4 space-y-2 text-sm">
                  {items.map((item) => (
                    <li key={`${item.productId}-${item.variantId}`} className="flex justify-between gap-2">
                      <span className="truncate">
                        {item.name}
                        {item.size && ` (${item.size})`} × {item.quantity}
                      </span>
                      <span className="shrink-0">{formatPrice(item.price * item.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>Delivery fee</span>
                  {shippingFee !== null ? (
                    <span>{formatPrice(shippingFee)}</span>
                  ) : (
                    <span className="text-black/60">
                      {formData.governorate ? SHIPPING_PENDING_LABEL : "Select governorate"}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex justify-between border-t border-cream-dark pt-4 font-body text-xl">
                  <span>Total</span>
                  <span className="text-brown">{formatPrice(total)}</span>
                </div>
                {shippingFee === null && (
                  <p className="mt-1 text-right text-xs text-black/50">excluding delivery</p>
                )}
                <PolicyNote className="mt-4" shippingKnown={shippingFee !== null} />
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}