// WhatsApp helpers. Dependency-free: used by server and client components.
//
// The store's number comes from Settings → WhatsApp (single source of truth).
// wa.me needs an international number, digits only, no "+" and no leading
// zeros — but owners type numbers like "01012345678" or "+20 101 234 5678".

const DEFAULT_COUNTRY_CODE = "20"; // Egypt

/**
 * Normalises a phone number for wa.me links. Returns `null` when the input
 * can't be a valid number (so callers can hide the link instead of linking
 * to a wrong chat).
 *
 *   "01012345678"        -> "201012345678"
 *   "+20 101 234 5678"   -> "201012345678"
 *   "0020 101 234 5678"  -> "201012345678"
 *   "1012345678"         -> "201012345678"
 *   "+44 7700 900123"    -> "447700900123"
 */
export function normalizeWhatsAppNumber(
  input: string | null | undefined,
  countryCode: string = DEFAULT_COUNTRY_CODE
): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("00")) {
    digits = digits.slice(2); // international prefix
  } else if (digits.startsWith("0")) {
    digits = countryCode + digits.slice(1); // national format
  } else if (digits.length === 10 && digits.startsWith("1")) {
    digits = countryCode + digits; // Egyptian mobile typed without the 0
  }

  // E.164: at most 15 digits; anything shorter than 8 is not a real number.
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

/** `https://wa.me/<number>?text=...`, or `null` if there is no valid number. */
export function buildWhatsAppUrl(
  number: string | null | undefined,
  message?: string
): string | null {
  const normalized = normalizeWhatsAppNumber(number);
  if (!normalized) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${text}`;
}
