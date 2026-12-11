import { absoluteUrl } from "@/lib/site-url";

export function languageAlternates(path: string) {
  const pathname = path.startsWith("/") ? path : `/${path}`;
  return {
    "ar-EG": absoluteUrl(pathname),
    en: absoluteUrl(`/en${pathname === "/" ? "" : pathname}`),
    "x-default": absoluteUrl(pathname),
  };
}

export function openGraphLocale(locale: string): "ar_EG" | "en_US" {
  return locale === "ar" ? "ar_EG" : "en_US";
}

export function localizedSeo(locale: string, path: string) {
  return {
    alternates: { languages: languageAlternates(path) },
    openGraph: { locale: openGraphLocale(locale) },
  };
}
