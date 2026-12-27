// Small fetch helpers for the admin UI (client side).
//
// The API answers errors as `{ error: string, details?: zod-flatten }`. The old
// pages did `fetch().then(r => r.json()).then(setState)`, so an error response
// ({ error }) ended up in state and `.map` crashed the page. These helpers turn
// any non-2xx / non-JSON / network failure into a thrown Error with a message
// that is safe to show.

import { getAdminTranslator } from "@/lib/admin-i18n";

interface ErrorBody {
  error?: unknown;
  code?: unknown;
  details?: { fieldErrors?: Record<string, string[] | undefined>; formErrors?: string[] };
}

function getClientAdminLocale(): "en" | "ar" {
  if (typeof document !== "undefined") {
    const match = /(?:^|;\s*)ADMIN_LOCALE=(ar|en)(?:;|$)/.exec(document.cookie);
    if (match) return match[1] as "en" | "ar";
    if (document.documentElement.lang === "ar" || document.documentElement.dir === "rtl") {
      return "ar";
    }
  }
  return "en";
}

function translateApiCode(code: string, locale: "en" | "ar"): string | null {
  if (!/^[A-Z0-9_]+$/.test(code)) return null;
  const t = getAdminTranslator(locale);
  const key = `admin.apiErrors.${code}`;
  const translated = t(key);
  return translated !== key ? translated : null;
}

/** Parse a JSON body without ever throwing (empty / HTML error pages → `{}`). */
export async function readJson<T = unknown>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    return {} as T;
  }
}

/** Best human-readable message for an API error body. */
export function apiErrorMessage(data: unknown, fallback: string, locale?: "en" | "ar"): string {
  const activeLocale = locale ?? getClientAdminLocale();
  const body = (data ?? {}) as ErrorBody;
  const fieldErrors = body.details?.fieldErrors;
  if (fieldErrors) {
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) return `${field}: ${messages[0]}`;
    }
  }
  const formError = body.details?.formErrors?.[0];
  if (formError) return formError;
  if (typeof body.code === "string") {
    const translated = translateApiCode(body.code, activeLocale);
    if (translated) return translated;
  }
  if (typeof body.error === "string" && body.error) {
    const translated = translateApiCode(body.error, activeLocale);
    if (translated) return translated;
    return body.error;
  }
  return translateApiCode(fallback, activeLocale) ?? fallback;
}

/** fetch + JSON, throwing `Error(message)` on network errors and non-2xx. */
export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  fallbackError = "GENERIC_ERROR"
): Promise<T> {
  const activeLocale = getClientAdminLocale();
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch {
    throw new Error(translateApiCode("NETWORK_ERROR", activeLocale) ?? "Network error");
  }
  const data = await readJson<T>(res);
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error(translateApiCode("SESSION_EXPIRED", activeLocale) ?? "Session expired");
    }
    throw new Error(apiErrorMessage(data, fallbackError, activeLocale));
  }
  return data;
}

/** Like fetchJson but guarantees an array (a 200 with a wrong shape is an error). */
export async function fetchList<T>(
  input: RequestInfo | URL,
  fallbackError = "FETCH_FAILED"
): Promise<T[]> {
  const activeLocale = getClientAdminLocale();
  const data = await fetchJson<unknown>(input, undefined, fallbackError);
  if (!Array.isArray(data)) {
    throw new Error(translateApiCode(fallbackError, activeLocale) ?? fallbackError);
  }
  return data as T[];
}
