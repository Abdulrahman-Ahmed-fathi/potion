const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV field and neutralizes spreadsheet formula injection
 * by prefixing values starting with =, +, -, @, tab, or CR with an apostrophe.
 */
export function escapeCsvField(field: unknown): string {
  if (field === null || field === undefined) return "";
  const raw = String(field);
  const safe = FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  if (
    safe.includes(",") ||
    safe.includes('"') ||
    safe.includes("\n") ||
    safe.includes("\r")
  ) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
