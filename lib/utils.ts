import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": ["text-eyebrow", "text-caption", "text-badge"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
}

/**
 * URL slug from a name. Keeps letters and digits of ANY script (Arabic names
 * used to be stripped to an empty slug), drops punctuation and Arabic
 * diacritics/tatweel, and collapses separators to "-".
 */
export function generateSlug(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // harakat + tatweel
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Slug that is never empty (a name made only of symbols would otherwise
 * produce "" and fail validation): falls back to `<fallbackPrefix>-<random>`.
 */
export function slugOrFallback(name: string, fallbackPrefix = "item"): string {
  return generateSlug(name) || `${fallbackPrefix}-${Math.random().toString(36).slice(2, 7)}`;
}

export function generateOrderNumber(sequence: number, now: Date = new Date()): string {
  // Egypt calendar date (servers run in UTC; an order at 1 AM Cairo time is "today").
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .replace(/-/g, "");
  const seq = String(sequence).padStart(4, "0");
  // 5-character alphanumeric random part to reduce collision probability.
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase().padEnd(5, "0");
  return `ORD-${date}-${seq}-${rand}`;
}

export function parseJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function parseFragranceNotes(notes: string | null): {
  top: string[];
  heart: string[];
  base: string[];
} {
  if (!notes) return { top: [], heart: [], base: [] };
  try {
    const parsed = JSON.parse(notes);
    return {
      top: parsed.top || [],
      heart: parsed.heart || [],
      base: parsed.base || [],
    };
  } catch {
    return { top: [], heart: [], base: [] };
  }
}


