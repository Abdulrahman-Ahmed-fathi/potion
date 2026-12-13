import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/revalidate-tags";

// Call these after an admin change so the storefront shows it immediately
// instead of waiting for the cache safety-net timer.

/** Products, variants/stock or categories changed. */
export function revalidateCatalog(): void {
  revalidateTag(CACHE_TAGS.catalog);
  // Invalidate both localized storefront trees after a bilingual catalog edit.
  revalidatePath("/ar", "layout");
  revalidatePath("/en", "layout");
}

/** Stock changed (order placed / cancelled): refresh cached catalogue data only. */
export function revalidateStock(): void {
  revalidateTag(CACHE_TAGS.catalog);
}

/** Site settings changed (they also feed the layout: name, footer, WhatsApp...). */
export function revalidateSettings(): void {
  revalidateTag(CACHE_TAGS.settings);
  revalidatePath("/", "page");
  revalidatePath("/", "layout");
}

/** Shipping prices changed. */
export function revalidateShipping(): void {
  revalidateTag(CACHE_TAGS.shipping);
}

/** Admin layout badges (orders count, unread messages). */
export function revalidateAdminBadges(): void {
  revalidateTag(CACHE_TAGS.adminBadges);
}
