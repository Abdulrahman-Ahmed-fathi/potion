import { getAdminTranslator } from "@/lib/admin-i18n";

export interface LocalizableAdminEvent {
  message: string;
  meta?: string | null;
}

export function localizeAdminEvent(event: LocalizableAdminEvent, locale: string): string {
  if (!event.message.startsWith("i18n.")) return event.message;
  let values: Record<string, string | number> = {};
  if (event.meta) {
    try {
      const parsed: unknown = JSON.parse(event.meta);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        values = Object.fromEntries(Object.entries(parsed).filter(([, value]) => ["string", "number"].includes(typeof value))) as Record<string, string | number>;
      }
    } catch {
      return event.message;
    }
  }
  const t = getAdminTranslator(locale);
  if (typeof values.result === "string") values.result = t(`admin.events.contactResult.${values.result}`);
  const translated = t(event.message.slice(5), values);
  return translated.startsWith("admin.") ? event.message : translated;
}
