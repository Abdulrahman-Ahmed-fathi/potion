import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { createOrderSchema } from "@/lib/validations";
import { generateOrderNumber } from "@/lib/utils";
import { startOfCairoDay } from "@/lib/time";
import { sendOrderEmails } from "@/lib/email";
import { getClientIp } from "@/lib/rate-limit";
import {
  checkDbRateLimit,
  dbRetryAfterSeconds,
  isDbRateLimited,
  recordDbHit,
} from "@/lib/rate-limit-db";
import { syncProductStock, recordStockEvent } from "@/lib/inventory";
import { getVariantDisplayPrice } from "@/lib/products";
import { getSiteSettings } from "@/lib/data";
import { resolveShippingFee } from "@/lib/shipping";
import { formatDeliveryRange } from "@/lib/shipping-types";
import { revalidateStock, revalidateAdminBadges } from "@/lib/revalidate";
import {
  calculateBundleStock,
  calculateBundlePricing,
  formatBundleSnapshot,
  isBundleWithinWindow,
} from "@/lib/bundle";
import { generateReceiptToken } from "@/lib/receipt-token";
import { normalizeOrderLocale } from "@/lib/order-locale";

// Rate limiting (per client IP, in-memory — see lib/rate-limit.ts).
//  - PLACED:   orders actually created. Strict, but counts only successes, so a
//              typo or an out-of-stock error never uses up a customer's quota.
//  - ATTEMPTS: every request. Generous; only there to stop request floods.
// Mobile carriers in Egypt put many customers behind one IP, hence the headroom.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_ORDERS_PER_WINDOW = 10;
const MAX_ATTEMPTS_PER_WINDOW = 60;

// Max time a customer waits on order emails before we answer anyway.
const EMAIL_WAIT_MS = 6000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Connection / timeout class of Prisma errors (safe to retry). */
function isTransientDbError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return ["P1001", "P1002", "P1008", "P1017", "P2024", "P2028"].includes(error.code);
  }
  return false;
}

type UnavailableReason = "not_found" | "out_of_stock" | "insufficient_stock";

interface UnavailableItem {
  variantId: string;
  productId: string;
  name?: string;
  size?: string;
  reason: UnavailableReason;
  available: number;
}

/** Thrown inside the transaction when a variant no longer has enough stock. */
class StockConflictError extends Error {
  constructor(public variantId: string) {
    super(`Insufficient stock for variant ${variantId}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const placedKey = ip ? `order:${ip}` : null;
    if (
      ip &&
      placedKey &&
      ((await isDbRateLimited(placedKey, MAX_ORDERS_PER_WINDOW, { failOpen: true })) ||
        !(await checkDbRateLimit(`order-attempt:${ip}`, MAX_ATTEMPTS_PER_WINDOW, WINDOW_MS, {
          failOpen: true,
        })))
    ) {
      const retryAfter = Math.max(
        await dbRetryAfterSeconds(placedKey),
        await dbRetryAfterSeconds(`order-attempt:${ip}`)
      );
      return NextResponse.json(
        {
          error: `Too many orders from your network in a short time. Please try again in ${Math.ceil(
            retryAfter / 60
          )} minute(s), or contact us directly.`,
        },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid order data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Retry of a request we already handled (double click, dropped response):
    // answer with the same order instead of creating another one. Only the
    // order number is returned — never the customer's details.
    if (data.idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: data.idempotencyKey },
        select: { orderNumber: true, status: true, total: true, shippingFee: true },
      });
      if (existing) return NextResponse.json(existing, { status: 200 });
    }

    // The same variant may appear on more than one line: merge them so the
    // stock check and the decrement see the real total quantity.
    const lines = new Map<string, { productId: string; variantId: string; quantity: number }>();
    for (const item of data.items) {
      const existing = lines.get(item.variantId);
      if (existing) existing.quantity += item.quantity;
      else lines.set(item.variantId, { ...item });
    }
    const orderLines = [...lines.values()];

    const productIds = [...new Set(orderLines.map((i) => i.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: {
        variants: true,
        bundleItems: {
          include: {
            variant: {
              include: {
                product: {
                  select: { id: true, name: true, isActive: true },
                },
              },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    const unavailable: UnavailableItem[] = [];
    for (const item of orderLines) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant) {
        unavailable.push({
          variantId: item.variantId,
          productId: item.productId,
          name: product?.name,
          reason: "not_found",
          available: 0,
        });
      } else if (product.type === "BUNDLE") {
        if (!isBundleWithinWindow(product)) {
          unavailable.push({
            variantId: item.variantId,
            productId: product.id,
            name: product.name,
            reason: "not_found",
            available: 0,
          });
          continue;
        }

        if (!product.bundleItems || product.bundleItems.length < 2) {
          unavailable.push({
            variantId: item.variantId,
            productId: product.id,
            name: product.name,
            reason: "not_found",
            available: 0,
          });
          continue;
        }

        const hasUnavailableComponent = product.bundleItems.some(
          (bi) => !bi.variant || !bi.variant.product?.isActive
        );

        if (hasUnavailableComponent) {
          unavailable.push({
            variantId: item.variantId,
            productId: product.id,
            name: product.name,
            reason: "not_found",
            available: 0,
          });
          continue;
        }

        const bundleAvailableStock = calculateBundleStock(
          product.bundleItems.map((bi) => ({
            quantity: bi.quantity,
            stock: bi.variant.stock,
          }))
        );

        if (bundleAvailableStock < item.quantity) {
          unavailable.push({
            variantId: item.variantId,
            productId: product.id,
            name: product.name,
            size: variant.size,
            reason: bundleAvailableStock <= 0 ? "out_of_stock" : "insufficient_stock",
            available: Math.max(bundleAvailableStock, 0),
          });
        }
      } else if (variant.stock < item.quantity) {
        unavailable.push({
          variantId: variant.id,
          productId: product.id,
          name: product.name,
          size: variant.size,
          reason: variant.stock <= 0 ? "out_of_stock" : "insufficient_stock",
          available: Math.max(variant.stock, 0),
        });
      }
    }

    if (unavailable.length > 0) {
      return NextResponse.json(
        { error: "Some items in your cart are no longer available", unavailable },
        { status: 409 }
      );
    }

    let subtotal = 0;
    const orderItems = orderLines.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const variant = product.variants.find((v) => v.id === item.variantId)!;
      const pricing = getVariantDisplayPrice(product, variant);
      const lineTotal = pricing.price * item.quantity;
      subtotal += lineTotal;

      let bundleItemsSnapshot: string | null = null;
      if (product.type === "BUNDLE" && product.bundleItems) {
        const bundlePricing = calculateBundlePricing(
          product.bundleItems.map((bi) => ({
            variantId: bi.variantId,
            quantity: bi.quantity,
            price: bi.variant.price,
            name: bi.variant.product.name,
            size: bi.variant.size,
          })),
          pricing.price
        );

        const snapshotLines = product.bundleItems.map((bi, idx) => ({
          variantId: bi.variantId,
          name: bi.variant.product.name,
          size: bi.variant.size,
          quantity: bi.quantity,
          regularPrice: bi.variant.price,
          effectiveUnitPrice: bundlePricing.lines[idx]?.effectiveUnitPrice ?? bi.variant.price,
        }));

        bundleItemsSnapshot = formatBundleSnapshot(snapshotLines);
      }

      return {
        productId: product.id,
        variantId: variant.id,
        size: variant.size,
        quantity: item.quantity,
        price: pricing.price,
        name: product.name,
        nameAr: product.nameAr ?? null,
        bundleItemsSnapshot,
      };
    });

    const discount = 0;
    const total = Math.round((subtotal - discount) * 100) / 100;

    // Delivery fee: always the server's own price for the governorate. If the
    // customer saw a different number (admin changed it meanwhile), ask them to
    // confirm again instead of silently charging another amount.
    const shippingFee = await resolveShippingFee(data.governorate);
    if (
      data.expectedShippingFee !== undefined &&
      (data.expectedShippingFee ?? null) !== shippingFee
    ) {
      return NextResponse.json(
        {
          error: "The delivery fee for your governorate has changed. Please review the new total and confirm again.",
          code: "SHIPPING_FEE_CHANGED",
          shippingFee,
        },
        { status: 409 }
      );
    }

    const cairoDay = startOfCairoDay();
    const todayOrders = await prisma.order.count({
      where: { createdAt: { gte: cairoDay } },
    });
    let orderNumber = generateOrderNumber(todayOrders + 1);

    let order;
    let attempts = 0;
    while (true) {
      attempts++;
      try {
      order = await prisma.$transaction(async (tx) => {
        // Atomic conditional decrement: succeeds only while enough stock is
        // left, so two customers racing for the last unit cannot both win.
        const productsToSync = new Set<string>(productIds);
        const reservedEvents: Array<{ productId: string; variantId: string; delta: number }> = [];

        for (const item of orderLines) {
          const product = products.find((p) => p.id === item.productId)!;
          if (product.type === "BUNDLE") {
            for (const bi of product.bundleItems) {
              const decrementQty = item.quantity * bi.quantity;
              const result = await tx.productVariant.updateMany({
                where: { id: bi.variantId, stock: { gte: decrementQty } },
                data: { stock: { decrement: decrementQty } },
              });
              if (result.count !== 1) throw new StockConflictError(bi.variantId);
              productsToSync.add(bi.variant.productId);
              reservedEvents.push({
                productId: bi.variant.productId,
                variantId: bi.variantId,
                delta: -decrementQty,
              });
            }
          } else {
            const result = await tx.productVariant.updateMany({
              where: { id: item.variantId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (result.count !== 1) throw new StockConflictError(item.variantId);
            reservedEvents.push({
              productId: product.id,
              variantId: item.variantId,
              delta: -item.quantity,
            });
          }
        }

        // Product.stock is recomputed from variants (and components for bundles).
        for (const pId of productsToSync) {
          await syncProductStock(tx, pId);
        }

        const created = await tx.order.create({
          data: {
            orderNumber,
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phone,
            address: data.address,
            city: data.city,
            governorate: data.governorate,
            notes: data.notes,
            locale: normalizeOrderLocale(data.locale),
            idempotencyKey: data.idempotencyKey,
            subtotal,
            discount,
            total,
            shippingFee,
            items: { create: orderItems },
          },
          include: { items: { include: { product: true } } },
        });

        await tx.orderEvent.create({
          data: {
            orderId: created.id,
            type: "STATUS_CHANGE",
            message: "Order placed — status: PENDING",
          },
        });

        for (const ev of reservedEvents) {
          await recordStockEvent(tx, {
            productId: ev.productId,
            variantId: ev.variantId,
            delta: ev.delta,
            reason: "ORDER_RESERVE",
            orderId: created.id,
          });
        }

        return created;
        // Interactive transactions default to 5 s, which a remote database
        // (Neon, cold start) can exceed: give them room instead of failing.
      }, { maxWait: 10000, timeout: 30000 });
      // Success — exit the retry loop.
      break;
      } catch (error) {
      // Two identical requests raced past the lookup above: the unique key let
      // only one create the order (the other's stock changes were rolled back).
      if (
        data.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        // Check whether it was the idempotencyKey that conflicted (duplicate
        // request) or the orderNumber (two orders landed in the same millisecond).
        const conflictFields =
          (error.meta?.target as string[] | undefined) ?? [];
        const isIdempotencyConflict = conflictFields.some((f) =>
          f.toLowerCase().includes("idempotency")
        );
        if (isIdempotencyConflict) {
          const existing = await prisma.order.findUnique({
            where: { idempotencyKey: data.idempotencyKey },
            select: { orderNumber: true, status: true, total: true, shippingFee: true, createdAt: true },
          });
          if (existing) {
            const receiptToken = generateReceiptToken(existing.orderNumber, existing.createdAt);
            return NextResponse.json({ ...existing, receiptToken }, { status: 200 });
          }
        }
        // orderNumber conflict: regenerate and retry once.
        if (attempts < 2) {
          orderNumber = generateOrderNumber(todayOrders + 1);
          continue;
        }
      }
      if (error instanceof StockConflictError) {
        // Someone else bought the stock between our check and the transaction.
        const variant = await prisma.productVariant.findUnique({
          where: { id: error.variantId },
          include: { product: { select: { id: true, name: true } } },
        });
        const available = Math.max(variant?.stock ?? 0, 0);
        const conflict: UnavailableItem = {
          variantId: error.variantId,
          productId: variant?.product.id ?? "",
          name: variant?.product.name,
          size: variant?.size,
          reason: available <= 0 ? "out_of_stock" : "insufficient_stock",
          available,
        };
        return NextResponse.json(
          { error: "Some items in your cart are no longer available", unavailable: [conflict] },
          { status: 409 }
        );
      }
      throw error;
      }
    }

    // The order exists: now it counts against this client's quota.
    if (placedKey) await recordDbHit(placedKey, WINDOW_MS, { failOpen: true });
    // Stock changed: product pages must not keep showing the old availability.
    revalidateStock();
    revalidateAdminBadges();

    // Emails must never fail or delay a placed order. sendOrderEmails never
    // throws and has its own SMTP timeouts; we additionally cap how long the
    // customer waits for it.
    let emailStatus = "not_sent";
    try {
      const [settings, rateRow] = await Promise.all([
        getSiteSettings(),
        prisma.shippingRate.findUnique({
          where: { governorate: order.governorate },
          select: { minDays: true, maxDays: true, isActive: true },
        }),
      ]);
      const deliveryEstimate = rateRow?.isActive
        ? formatDeliveryRange(rateRow.minDays, rateRow.maxDays)
        : null;
      await withTimeout(
        sendOrderEmails(order, settings.storeName, {
          ownerNotificationEmail: settings.ownerNotificationEmail,
          deliveryEstimate,
        }),
        EMAIL_WAIT_MS
      );
      emailStatus = "sent";
    } catch (error) {
      console.error(`[Email] Order ${order.orderNumber} emails not confirmed sent:`, error);
      emailStatus = "failed";
    }

    // Record email status in an OrderEvent and Order field
    try {
      await prisma.$transaction([
        prisma.orderEvent.create({
          data: {
            orderId: order.id,
            type: "EMAIL",
            message: `Order confirmation emails: ${emailStatus}`,
            meta: JSON.stringify({ emailStatus }),
          },
        }),
        prisma.order.update({
          where: { id: order.id },
          data: { lastEmailStatus: emailStatus },
        }),
      ]);
    } catch (e) {
      console.error("[Email] Failed to record email event:", e);
    }

    const receiptToken = generateReceiptToken(order.orderNumber, order.createdAt);

    return NextResponse.json(
      {
        orderNumber: order.orderNumber,
        status: order.status,
        total: order.total,
        shippingFee: order.shippingFee,
        receiptToken,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Order creation failed:", error);
    // Database unreachable / waking up / busy: nothing was saved, so the same
    // request (same idempotency key) can safely be retried.
    if (isTransientDbError(error)) {
      return NextResponse.json(
        { error: "The server is busy for a moment. Please try placing your order again." },
        { status: 503, headers: { "Retry-After": "5" } }
      );
    }
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
