"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { ChevronRight, Home } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  const t = useTranslations("store.breadcrumbs");
  const labelKeys: Record<string, string> = {
    Home: "home",
    Products: "products",
    Bundles: "bundles",
    Brands: "brands",
    About: "about",
  };
  const translate = (label: string) => (labelKeys[label] ? t(labelKeys[label]) : label);
  return (
    <nav
      aria-label={t("ariaLabel")}
      className={`flex items-center gap-1.5 text-xs text-muted ${className}`}
    >
      <Link
        href="/"
        className="flex items-center gap-1 hover:text-primary transition-colors"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="sr-only">{t("home")}</span>
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <div key={index} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-black/30 rtl:rotate-180" />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-primary transition-colors truncate max-w-[140px] sm:max-w-none"
              >
                {translate(item.label)}
              </Link>
            ) : (
              <span className="text-black/80 font-medium truncate max-w-[160px] sm:max-w-none">
                {translate(item.label)}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
