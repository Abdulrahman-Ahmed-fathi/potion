import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";
import type { AppLocale } from "@/i18n/routing";

const MESSAGES = { en: enMessages, ar: arMessages } as const;

export function getAdminTranslator(locale: AppLocale | string = "en") {
  const dict = locale === "ar" ? MESSAGES.ar : MESSAGES.en;
  return function t(keyPath: string, vars?: Record<string, string | number>): string {
    const parts = keyPath.split(".");
    let cur: unknown = dict;
    for (const part of parts) {
      if (cur && typeof cur === "object" && part in (cur as Record<string, unknown>)) {
        cur = (cur as Record<string, unknown>)[part];
      } else {
        return keyPath;
      }
    }
    if (typeof cur !== "string") return keyPath;
    const withPlural = cur.replace(/\{(\w+), plural, ((?:\w+ \{[^{}]*\}\s*)+)\}/g, (whole, name: string, choices: string) => {
      const count = Number(vars?.[name] ?? 0);
      const options = Object.fromEntries([...choices.matchAll(/(\w+) \{([^{}]*)\}/g)].map((match) => [match[1], match[2]]));
      const category = new Intl.PluralRules(locale === "ar" ? "ar" : "en").select(count);
      return String(options[category] ?? options.other ?? whole).replace(/#/g, String(count));
    });
    if (!vars) return withPlural;
    return withPlural.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
  };
}
