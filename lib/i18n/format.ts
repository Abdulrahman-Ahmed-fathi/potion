import type { AppLocale } from "@/i18n/routing";

const EGYPT_TZ = "Africa/Cairo";

function intlLocale(locale: AppLocale): string {
  // Always use Western digits (latn) for Egyptian store consistency
  return locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG";
}

/**
 * Formats an EGP price with Western digits and no fractions unless needed.
 * Example: 450 -> "450 EGP" (en) / "450 ج.م" (ar)
 */
export function formatI18nPrice(amount: number, locale: AppLocale = "en"): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.abs(safe % 1) > 0.001;
  const formatted = new Intl.NumberFormat(intlLocale(locale), {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(safe);
  return locale === "ar" ? `${formatted} ج.م` : `${formatted} EGP`;
}

/** Formats a number using Western digits. */
export function formatI18nNumber(value: number, locale: AppLocale = "en"): string {
  return new Intl.NumberFormat(intlLocale(locale)).format(value);
}

/** Formats date and time in Egypt time (Africa/Cairo), locale-aware. */
export function formatI18nDateTime(
  date: Date | string | number,
  locale: AppLocale = "en"
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: EGYPT_TZ,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Formats a date only in Egypt time (Africa/Cairo), locale-aware. */
export function formatI18nDate(
  date: Date | string | number,
  locale: AppLocale = "en"
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: EGYPT_TZ,
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

/** Formats relative time (e.g. "2 hours ago" / "قبل ساعتين"). */
export function formatI18nRelativeTime(
  date: Date | string | number,
  locale: AppLocale = "en",
  now: Date = new Date()
): string {
  const d = date instanceof Date ? date : new Date(date);
  const diffSeconds = Math.round((d.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSeconds);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });

  if (abs < 60) return rtf.format(diffSeconds, "second");
  const diffMinutes = Math.round(diffSeconds / 60);
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, "minute");
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
  const diffDays = Math.round(diffHours / 24);
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, "day");
  const diffMonths = Math.round(diffDays / 30);
  if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, "month");
  return rtf.format(Math.round(diffDays / 365), "year");
}

/**
 * Selects the CLDR plural category for the given locale ("zero" | "one" | "two" | "few" | "many" | "other").
 * Arabic uses all 6 CLDR plural forms; English uses "one" and "other".
 */
export function getPluralCategory(
  count: number,
  locale: AppLocale = "en"
): Intl.LDMLPluralRule {
  return new Intl.PluralRules(locale).select(count);
}
