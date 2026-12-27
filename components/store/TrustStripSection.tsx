
import {
  Banknote,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import type { SiteSettings } from "@prisma/client";

interface TrustItem {
  title: string;
  description: string;
}

interface TrustStripSectionProps {
  settings?: SiteSettings;
}

export async function TrustStripSection({
  settings,
}: TrustStripSectionProps) {
  const locale = await getLocale();
  const t = await getTranslations("store.trust");
  let items: TrustItem[] = [
    { title: t("codTitle"), description: t("codDescription") },
    { title: t("authenticTitle"), description: t("authenticDescription") },
    { title: t("craftTitle"), description: t("craftDescription") },
    { title: t("deliveryTitle"), description: t("deliveryDescription") },
  ];

  const rawTrust = locale === "ar"
    ? settings?.trustStripItemsAr
    : settings?.trustStripItems;

  if (rawTrust) {
    try {
      const parsed =
        typeof rawTrust === "string"
          ? JSON.parse(rawTrust)
          : rawTrust;

      if (Array.isArray(parsed) && parsed.length > 0) {
        items = parsed;
      }
    } catch {
      // Fallback to default promises
    }
  }

  const icons = [Banknote, ShieldCheck, Sparkles, Truck];

  return (
    <section className="relative border-y border-line/70 bg-white py-8 md:py-10">
      <div className="mx-auto max-w-container px-4 lg:px-8">

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-5 lg:grid-cols-4 lg:gap-0">

          {items.slice(0, 4).map((item, index) => {
            const IconComponent = icons[index % icons.length];

            return (
              <div
                key={index}
                className={`group relative flex items-center gap-4 rounded-2xl px-3 py-4 transition-colors duration-300 hover:bg-canvas/60 sm:px-4 lg:rounded-none lg:px-5 ${
                  index !== 0
                    ? "lg:border-s lg:border-line/70"
                    : ""
                }`}
              >
                {/* Icon */}
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/10 bg-blush/50 transition-all duration-300 group-hover:border-primary/25 group-hover:bg-blush">
                  <IconComponent className="h-[21px] w-[21px] stroke-[1.7] text-burgundy transition-transform duration-300 group-hover:scale-110" />
                </div>

                {/* Content */}
                <div className="min-w-0">
                  <h3 className="font-sans text-[13px] font-bold leading-snug text-ink sm:text-sm">
                    {item.title}
                  </h3>

                  <p className="mt-1.5 leading-[1.7] text-muted sm:text-xs text-caption">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}

        </div>
      </div>
    </section>
  );
}
