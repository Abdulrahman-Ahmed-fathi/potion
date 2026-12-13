/** Pure product formatting and variant selection helpers shared by client UI. */
export function getDefaultVariant<T extends { isDefault: boolean }>(product: { variants: T[] }): T | null {
  return product.variants.find((variant) => variant.isDefault) || product.variants[0] || null;
}

export function getInitialVariant<T extends { isDefault: boolean; stock: number }>(product: { variants: T[] }): T | null {
  const preferred = getDefaultVariant(product);
  if (preferred && preferred.stock > 0) return preferred;
  return product.variants.find((variant) => variant.stock > 0) || preferred;
}

export function getVariantDisplayPrice(
  product: { comparePrice?: number | null },
  variant: { price: number }
): { price: number; comparePrice: number | null; hasSale: boolean } {
  const comparePrice = product.comparePrice != null && product.comparePrice > variant.price
    ? product.comparePrice
    : null;
  return { price: variant.price, comparePrice, hasSale: comparePrice != null };
}

export function getProductDisplayPrice(product: {
  price: number;
  comparePrice?: number | null;
  variants?: { price: number; isDefault: boolean }[];
}): { price: number; comparePrice: number | null; hasSale: boolean } {
  const variant = product.variants?.find((item) => item.isDefault) || product.variants?.[0];
  const price = variant?.price ?? product.price;
  const comparePrice = product.comparePrice != null && product.comparePrice > price
    ? product.comparePrice
    : null;
  return { price, comparePrice, hasSale: comparePrice != null };
}
