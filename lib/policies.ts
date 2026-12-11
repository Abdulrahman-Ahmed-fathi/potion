import { prisma } from "@/lib/prisma";

export const POLICY_SLUGS = ["shipping", "returns", "privacy", "terms"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

export interface PolicyPageData {
  slug: PolicySlug;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  isPublished: boolean;
  updatedAt: string;
}

export const DEFAULT_POLICY_SEEDS: Record<
  PolicySlug,
  { titleEn: string; titleAr: string; bodyEn: string; bodyAr: string }
> = {
  shipping: {
    titleEn: "Shipping Policy",
    titleAr: "سياسة الشحن",
    bodyEn:
      "## Draft Policy (Please Review)\n\n- **Payment method:** Cash on delivery only across supported Egyptian governorates.\n- **Shipping fees:** Calculated per governorate at checkout.\n- **Estimated delivery:** Shown per governorate during checkout and in your order confirmation.",
    bodyAr:
      "## مسودة سياسة (يرجى المراجعة)\n\n- **طريقة الدفع:** الدفع عند الاستلام فقط لجميع المحافظات المدعومة في مصر.\n- **رسوم الشحن:** تُحتسب حسب المحافظة عند إتمام الطلب.\n- **مدة التوصيل المتوقعة:** تظهر حسب المحافظة أثناء إتمام الطلب وفي رسالة التأكيد.",
  },
  returns: {
    titleEn: "Returns & Exchanges Policy",
    titleAr: "سياسة الاسترجاع والاستبدال",
    bodyEn:
      "## Draft Policy (Please Review)\n\n- Opened fragrances and skincare items cannot be returned for hygiene reasons unless defective or damaged on arrival.\n- Unopened items in original sealed packaging may be requested for return within 14 days of delivery.",
    bodyAr:
      "## مسودة سياسة (يرجى المراجعة)\n\n- لا يمكن استرجاع العطور ومنتجات العناية المفتوحة لأسباب صحية إلا في حالة وجود عيب أو تلف عند الاستلام.\n- يمكن طلب استرجاع المنتجات غير المفتوحة وفي غلافها الأصلي خلال 14 يومًا من الاستلام.",
  },
  privacy: {
    titleEn: "Privacy Policy",
    titleAr: "سياسة الخصوصية",
    bodyEn:
      "## Draft Policy (Please Review)\n\n- We collect your name, phone number, email address, and delivery address solely to process and deliver your order.\n- We do not sell or share personal information with third parties outside order fulfillment.",
    bodyAr:
      "## مسودة سياسة (يرجى المراجعة)\n\n- نجمع الاسم ورقم الهاتف والبريد الإلكتروني وعنوان التوصيل فقط لتجهيز طلبك وتوصيله.\n- لا نبيع أو نشارك بياناتك الشخصية مع أي أطراف خارجية إلا بالقدر اللازم لتوصيل الطلب.",
  },
  terms: {
    titleEn: "Terms & Conditions",
    titleAr: "الشروط والأحكام",
    bodyEn:
      "## Draft Policy (Please Review)\n\n- All orders are confirmed by phone prior to dispatch.\n- Prices are listed in Egyptian Pounds (EGP) and shipping fees are added per governorate.",
    bodyAr:
      "## مسودة سياسة (يرجى المراجعة)\n\n- يتم تأكيد جميع الطلبات هاتفيًا قبل الشحن.\n- الأسعار بالجنيه المصري وتُضاف رسوم الشحن حسب المحافظة.",
  },
};

export async function getPolicyPageBySlug(slug: string): Promise<PolicyPageData | null> {
  if (!(POLICY_SLUGS as readonly string[]).includes(slug)) return null;
  const typedSlug = slug as PolicySlug;
  try {
    const row = await prisma.policyPage.findUnique({ where: { slug: typedSlug } });
    if (row) {
      return {
        slug: typedSlug,
        titleEn: row.titleEn,
        titleAr: row.titleAr,
        bodyEn: row.bodyEn,
        bodyAr: row.bodyAr,
        isPublished: row.isPublished,
        updatedAt: row.updatedAt.toISOString(),
      };
    }
  } catch {
    // Fallback to seed during build/cold DB
  }
  return {
    slug: typedSlug,
    ...DEFAULT_POLICY_SEEDS[typedSlug],
    isPublished: false,
    updatedAt: new Date(0).toISOString(),
  };
}

export async function getPublishedPolicySlugs(): Promise<PolicySlug[]> {
  try {
    const rows = await prisma.policyPage.findMany({
      where: { isPublished: true },
      select: { slug: true },
    });
    return rows
      .map((r) => r.slug)
      .filter((s): s is PolicySlug => (POLICY_SLUGS as readonly string[]).includes(s));
  } catch {
    return [];
  }
}

export async function getAllPolicyPages(): Promise<PolicyPageData[]> {
  try {
    const rows = await prisma.policyPage.findMany({ orderBy: { slug: "asc" } });
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    return POLICY_SLUGS.map((slug) => {
      const row = bySlug.get(slug);
      return row
        ? {
            slug,
            titleEn: row.titleEn,
            titleAr: row.titleAr,
            bodyEn: row.bodyEn,
            bodyAr: row.bodyAr,
            isPublished: row.isPublished,
            updatedAt: row.updatedAt.toISOString(),
          }
        : {
            slug,
            ...DEFAULT_POLICY_SEEDS[slug],
            isPublished: false,
            updatedAt: new Date(0).toISOString(),
          };
    });
  } catch {
    return POLICY_SLUGS.map((slug) => ({
      slug,
      ...DEFAULT_POLICY_SEEDS[slug],
      isPublished: false,
      updatedAt: new Date(0).toISOString(),
    }));
  }
}
