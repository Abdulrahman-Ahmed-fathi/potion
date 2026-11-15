import { Banknote, ShieldCheck, Sparkles, Truck } from "lucide-react";
import type { SiteSettings } from "@prisma/client";

interface TrustItem {
  title: string;
  description: string;
}

const DEFAULT_PROMISES: Array<{
  icon: typeof Banknote;
  title: string;
  description: string;
}> = [
  {
    icon: Banknote,
    title: "Cash on Delivery",
    description: "Pay safely in cash when your order arrives at your door.",
  },
  {
    icon: ShieldCheck,
    title: "100% Authentic Brands",
    description: "All partner perfumes (Musal Assaf, Abraq & more) are guaranteed genuine.",
  },
  {
    icon: Sparkles,
    title: "POTION Egyptian Craft",
    description: "Handcrafted house perfumes, skincare & haircare formulated in Egypt.",
  },
  {
    icon: Truck,
    title: "All Egypt Governorates",
    description: "Fast delivery with fixed shipping rates and real-time SMS tracking.",
  },
];

interface TrustStripSectionProps {
  settings?: SiteSettings;
}

export function TrustStripSection({ settings }: TrustStripSectionProps) {
  let items: TrustItem[] = DEFAULT_PROMISES;

  if (settings?.trustStripItems) {
    try {
      const parsed =
        typeof settings.trustStripItems === "string"
          ? JSON.parse(settings.trustStripItems)
          : settings.trustStripItems;
      if (Array.isArray(parsed) && parsed.length > 0) {
        items = parsed;
      }
    } catch {
      // fallback
    }
  }

  const icons = [Banknote, ShieldCheck, Sparkles, Truck];

  return (
    <section className="border-y border-line bg-white py-10">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, 4).map((item, index) => {
            const IconComponent = icons[index % icons.length];
            return (
              <div
                key={index}
                className="flex items-start gap-4 p-3 rounded-xl transition-colors hover:bg-canvas/30"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <IconComponent className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-sans font-bold text-base font-bold text-black">{item.title}</h3>
                  <p className="mt-1 text-xs text-black/60 leading-relaxed">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
