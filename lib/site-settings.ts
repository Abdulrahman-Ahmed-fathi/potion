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

/** Brand logo metadata with fallbacks, cached per request */
export async function getStoreLogo(): Promise<{
  logoUrl: string | null;
  logoLightUrl: string | null;
  logoWidth: number | null;
  logoHeight: number | null;
  storeName: string;
}> {
  try {
    const settings = await getSiteSettingsCached();
    return {
      logoUrl: settings.logoUrl?.trim() || "/potion-logo.png",
      logoLightUrl: settings.logoLightUrl?.trim() || "/potion-logo-light.png",
      logoWidth: settings.logoWidth || 1024,
      logoHeight: settings.logoHeight || 372,
      storeName: settings.storeName?.trim() || BRAND_NAME,
    };
  } catch {
    return {
      logoUrl: "/potion-logo.png",
      logoLightUrl: "/potion-logo-light.png",
      logoWidth: 1024,
      logoHeight: 372,
      storeName: BRAND_NAME,
    };
  }
}

/** Store favicon URL with fallback, cached per request */
export async function getStoreFavicon(): Promise<string> {
  try {
    const settings = await getSiteSettingsCached();
    return settings.faviconUrl?.trim() || "/potion-logo.png";
  } catch {
    return "/potion-logo.png";
  }
}
