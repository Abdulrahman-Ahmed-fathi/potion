"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter, LOCALE_COOKIE_NAME, type AppLocale } from "@/i18n/routing";
import { Globe } from "lucide-react";

const SCROLL_RESTORE_KEY = "potion:locale-switch-scroll";

interface LanguageSwitcherProps {
  variant?: "header" | "footer" | "mobile";
}

export function LanguageSwitcher({ variant = "header" }: LanguageSwitcherProps) {
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();

  const nextLocale: AppLocale = locale === "ar" ? "en" : "ar";
  const label = nextLocale === "ar" ? "العربية" : "English";

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SCROLL_RESTORE_KEY);
      if (saved !== null) {
        sessionStorage.removeItem(SCROLL_RESTORE_KEY);
        const y = Number(saved);
        if (Number.isFinite(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y));
        }
      }
    } catch {
      /* ignore */
    }
  }, [locale]);

  function handleSwitch(target: AppLocale) {
    if (target === locale) return;
    try {
      sessionStorage.setItem(SCROLL_RESTORE_KEY, String(window.scrollY));
    } catch {
      /* ignore */
    }
    document.cookie = `${LOCALE_COOKIE_NAME}=${target}; path=/; max-age=31536000; SameSite=Lax`;
    const search = typeof window !== "undefined" ? window.location.search : "";
    const href = search ? `${pathname}${search}` : pathname;
    router.replace(href, { locale: target, scroll: false });
  }

  if (variant === "footer") {
    return (
      <div className="flex items-center gap-2 text-xs">
        <Globe className="h-3.5 w-3.5 text-blush shrink-0" />
        <button
          type="button"
          onClick={() => handleSwitch("ar")}
          className={`transition-colors ${
            locale === "ar" ? "text-blush font-semibold underline" : "text-white/75 hover:text-white"
          }`}
          lang="ar"
        >
          العربية
        </button>
        <span className="text-white/40">|</span>
        <button
          type="button"
          onClick={() => handleSwitch("en")}
          className={`transition-colors ${
            locale === "en" ? "text-blush font-semibold underline" : "text-white/75 hover:text-white"
          }`}
          lang="en"
        >
          English
        </button>
      </div>
    );
  }

  if (variant === "mobile") {
    return (
      <div className="flex items-center gap-2 pt-2">
        <button
          type="button"
          onClick={() => handleSwitch("ar")}
          className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            locale === "ar"
              ? "border-primary bg-primary/10 text-primary"
              : "border-line text-ink hover:bg-blush/50"
          }`}
          lang="ar"
        >
          العربية
        </button>
        <button
          type="button"
          onClick={() => handleSwitch("en")}
          className={`flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            locale === "en"
              ? "border-primary bg-primary/10 text-primary"
              : "border-line text-ink hover:bg-blush/50"
          }`}
          lang="en"
        >
          English
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => handleSwitch(nextLocale)}
      aria-label={`Switch language to ${label}`}
      lang={nextLocale}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas/70 px-2.5 py-1 text-xs font-medium text-ink hover:border-primary/40 hover:text-primary transition-colors"
    >
      <Globe className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
