import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { getPolicyPageBySlug, getPublishedPolicySlugs } from "@/lib/policies";
import { renderSafeMarkdown } from "@/lib/markdown";
import { absoluteUrl } from "@/lib/site-url";
import { languageAlternates, openGraphLocale } from "@/lib/store-locale";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    return (await getPublishedPolicySlugs()).map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

interface PolicyPageProps {
  params: { locale: string; slug: string };
}

export async function generateMetadata({ params }: PolicyPageProps): Promise<Metadata> {
  const policy = await getPolicyPageBySlug(params.slug);
  if (!policy || !policy.isPublished) notFound();
  const isAr = params.locale === "ar";
  const title = isAr ? policy.titleAr : policy.titleEn;
  const description = (isAr ? policy.bodyAr : policy.bodyEn).replace(/[#*_`>\[\]()]/g, "").slice(0, 160);
  return {
    title,
    description,
    alternates: {
      canonical: absoluteUrl(isAr ? `/policies/${policy.slug}` : `/en/policies/${policy.slug}`),
      languages: languageAlternates(`/policies/${policy.slug}`),
    },
    openGraph: { title, description, type: "article", locale: openGraphLocale(params.locale) },
  };
}

export default async function PolicyPublicPage({ params }: PolicyPageProps) {
  setRequestLocale(params.locale);
  const policy = await getPolicyPageBySlug(params.slug);
  if (!policy || !policy.isPublished) notFound();

  const isAr = params.locale === "ar";
  const title = isAr ? policy.titleAr : policy.titleEn;
  const safeHtml = renderSafeMarkdown(isAr ? policy.bodyAr : policy.bodyEn);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 lg:px-8">
      <article className="rounded-2xl border border-line bg-surface p-6 sm:p-10 shadow-luxury-sm">
        <header className="border-b border-line pb-5 mb-6">
          <h1 className="font-serif text-3xl font-bold text-ink">{title}</h1>
        </header>
        <div
          className="prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </article>
    </main>
  );
}
