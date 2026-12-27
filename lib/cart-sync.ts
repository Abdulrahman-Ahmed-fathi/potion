import toast from "react-hot-toast";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { useCartStore, type CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";
import type { CartValidationResult } from "@/app/api/cart/validate/route";

const MAX_QTY_PER_LINE = 10;

export interface CartSyncResult {
  /** The server could not be reached; the cart was left untouched. */
  failed: boolean;
  /** Human-readable explanations of everything that changed. */
  messages: string[];
}

const label = (name: string, size?: string | null) =>
  size ? `${name} (${size})` : name;

/**
 * Reconciles the locally stored cart with the live catalogue:
 *  - removes lines whose product/size is gone or sold out,
 *  - lowers quantities that exceed current stock,
 *  - refreshes price, name, image and stock.
 * Never throws. Returns what changed so the caller can tell the customer.
 */
export async function syncCartWithServer(): Promise<CartSyncResult> {
  const { items, replaceItems } = useCartStore.getState();
  if (items.length === 0) return { failed: false, messages: [] };

  let results: CartValidationResult[];
  try {
    const res = await fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      }),
    });
    if (!res.ok) return { failed: true, messages: [] };
    const data = await res.json();
    results = data.results;
    if (!Array.isArray(results)) return { failed: true, messages: [] };
  } catch {
    return { failed: true, messages: [] };
  }

  const t = cartTranslator();
  const messages: string[] = [];
  const next: CartItem[] = [];

  for (const item of items) {
    const r = results.find(
      (x) => x.productId === item.productId && x.variantId === item.variantId
    );
    // No answer for this line: keep it, the order API will verify it.
    if (!r) {
      next.push(item);
      continue;
    }

    if (!r.available) {
      const name = r.name ?? item.name;
      const itemLabel = label(name, r.size ?? item.size);
      messages.push(
        r.reason === "out_of_stock"
          ? t("store.cartSync.soldOutRemoved", { item: itemLabel })
          : t("store.cartSync.unavailableRemoved", { item: label(name, item.size) })
      );
      continue;
    }

    const stock = r.stock ?? item.stock;
    const price = r.price ?? item.price;
    const quantity = Math.min(item.quantity, stock, MAX_QTY_PER_LINE);
    const name = r.name ?? item.name;
    const size = r.size ?? item.size;
    const itemLabel = label(name, size);

    if (quantity < item.quantity) {
      messages.push(
        t("store.cartSync.qtyUpdated", { count: quantity, item: itemLabel })
      );
    }
    if (price !== item.price) {
      messages.push(
        t("store.cartSync.priceChanged", {
          item: itemLabel,
          oldPrice: formatPrice(item.price),
          newPrice: formatPrice(price),
        })
      );
    }

    next.push({
      ...item,
      name,
      size,
      price,
      stock,
      quantity,
      slug: r.slug ?? item.slug,
      imageUrl: r.imageUrl ?? item.imageUrl,
      isBundle: r.isBundle !== undefined ? r.isBundle : item.isBundle,
      regularTotal: r.regularTotal !== undefined ? r.regularTotal : item.regularTotal,
      savingsAmount: r.savingsAmount !== undefined ? r.savingsAmount : item.savingsAmount,
      savingsPercent: r.savingsPercent !== undefined ? r.savingsPercent : item.savingsPercent,
      components: r.components !== undefined ? r.components : item.components,
    });
  }

  replaceItems(next);
  return { failed: false, messages };
}

/** Shows what changed (at most a few toasts) after a sync. */
function cartTranslator() {
  const locale =
    typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en";
  return getAdminTranslator(locale);
}

export function notifyCartSync(result: CartSyncResult): void {
  const t = cartTranslator();
  if (result.failed) {
    toast(t("admin.toasts.cartSyncFailed"), { duration: 5000 });
    return;
  }
  const shown = result.messages.slice(0, 3);
  shown.forEach((m) => toast.error(m, { duration: 7000 }));
  const rest = result.messages.length - shown.length;
  if (rest > 0) {
    toast.error(t("admin.toasts.cartMoreChanges", { count: rest }), {
      duration: 7000,
    });
  }
}
