// Small fetch helpers for the admin UI (client side).
//
// The API answers errors as `{ error: string, details?: zod-flatten }`. The old
// pages did `fetch().then(r => r.json()).then(setState)`, so an error response
// ({ error }) ended up in state and `.map` crashed the page. These helpers turn
// any non-2xx / non-JSON / network failure into a thrown Error with a message
// that is safe to show.

interface ErrorBody {
  error?: unknown;
  details?: { fieldErrors?: Record<string, string[] | undefined>; formErrors?: string[] };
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
export function apiErrorMessage(data: unknown, fallback: string): string {
  const body = (data ?? {}) as ErrorBody;
  const fieldErrors = body.details?.fieldErrors;
  if (fieldErrors) {
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) return `${field}: ${messages[0]}`;
    }
  }
  const formError = body.details?.formErrors?.[0];
  if (formError) return formError;
  return typeof body.error === "string" && body.error ? body.error : fallback;
}

/** fetch + JSON, throwing `Error(message)` on network errors and non-2xx. */
export async function fetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  fallbackError = "Something went wrong. Please try again."
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }
  const data = await readJson<T>(res);
  if (!res.ok) {
    if (res.status === 401) {
      throw new Error("Your session expired. Please sign in again.");
    }
    throw new Error(apiErrorMessage(data, fallbackError));
  }
  return data;
}

/** Like fetchJson but guarantees an array (a 200 with a wrong shape is an error). */
export async function fetchList<T>(
  input: RequestInfo | URL,
  fallbackError = "Failed to load data"
): Promise<T[]> {
  const data = await fetchJson<unknown>(input, undefined, fallbackError);
  if (!Array.isArray(data)) throw new Error(fallbackError);
  return data as T[];
}
