// Dependency-free cache tag names (shared by loaders and invalidation helpers).
export const CACHE_TAGS = {
  settings: "settings",
  catalog: "catalog", // products, variants (stock), categories
  shipping: "shipping",
  adminBadges: "admin-badges",
} as const;
