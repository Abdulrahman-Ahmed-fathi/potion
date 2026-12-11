export type OrderLocale = "ar" | "en";

export function normalizeOrderLocale(locale: unknown): OrderLocale {
  return locale === "ar" ? "ar" : "en";
}
