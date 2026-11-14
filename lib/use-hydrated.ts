"use client";

import { useEffect, useState } from "react";

/**
 * `false` during server rendering and the first client render, `true` after
 * mount. Persisted stores (cart, wishlist) already hold localStorage data on
 * the client's first render but not on the server; reading them before this
 * flips causes hydration mismatches and a flash of "empty cart".
 */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
