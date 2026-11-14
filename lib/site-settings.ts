import { getSiteSettings } from "@/lib/data";
import { BRAND_NAME } from "@/lib/brand";

/**
 * Per-request memoised settings, for server components, layouts and
 * `generateMetadata` (so the same request never queries the row twice).
 *
 * Server-only: `React.cache` is not available in client bundles, which is why
 * this lives apart from lib/products.ts (imported by client components).
 */
export const getSiteSettingsCached = getSiteSettings;

/** Store name for display, never empty. */
export async function getStoreName(): Promise<string> {
  try {
    const { storeName } = await getSiteSettingsCached();
    return storeName?.trim() || BRAND_NAME;
  } catch {
    // Used for <title>/metadata only: never let it take the whole page down.
    return BRAND_NAME;
  }
}
