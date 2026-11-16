import { createHmac, timingSafeEqual } from "crypto";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
}

/**
 * Creates an HMAC-SHA256 receipt token for a given order.
 * Format: `<hmac_base64url>|<timestamp_ms>`
 */
export function generateReceiptToken(
  orderNumber: string,
  createdAt: Date
): string {
  const ts = createdAt.getTime();
  const payload = `${orderNumber}:${ts}`;
  const hmac = createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${hmac}|${ts}`;
}

/**
 * Verifies the receipt token using constant-time comparison.
 * Returns false if invalid, expired, or malformed.
 */
export function verifyReceiptToken(
  token: string,
  orderNumber: string
): boolean {
  try {
    const pipeIdx = token.lastIndexOf("|");
    if (pipeIdx === -1) return false;
    const givenHmac = token.slice(0, pipeIdx);
    const ts = Number(token.slice(pipeIdx + 1));
    if (!Number.isFinite(ts)) return false;

    // Check expiry
    if (Date.now() - ts > TOKEN_TTL_MS) return false;

    // Recompute expected HMAC
    const payload = `${orderNumber}:${ts}`;
    const expectedHmac = createHmac("sha256", getSecret())
      .update(payload)
      .digest("base64url");

    // Constant-time comparison
    const a = Buffer.from(givenHmac);
    const b = Buffer.from(expectedHmac);
    if (a.length !== b.length) {
      // Length differs — still compare to avoid timing leak from early return
      // but return false
      timingSafeEqual(Buffer.alloc(b.length), b);
      return false;
    }
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
