/**
 * One-time localStorage key migration, so returning customers don't lose their
 * cart / wishlist when a storage key is renamed. Safe to call on the server
 * (no-op) and when storage is blocked (never throws).
 */
export function migrateLegacyKey(legacyKey: string, newKey: string): void {
  if (typeof window === "undefined") return;
  try {
    const legacy = window.localStorage.getItem(legacyKey);
    if (legacy === null) return;
    if (window.localStorage.getItem(newKey) === null) {
      window.localStorage.setItem(newKey, legacy);
    }
    window.localStorage.removeItem(legacyKey);
  } catch {
    // Storage unavailable (private mode, blocked cookies): nothing to migrate.
  }
}
