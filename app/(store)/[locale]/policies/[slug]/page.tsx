import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { getPolicyPageBySlug } from "@/lib/policies";
import { renderSafeMarkdown } from "@/lib/markdown";
import { absoluteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

interface PolicyPageProps {
  params: { locale: string; slug: string };
}

export async function generateMetadata({ params }: PolicyPageProps): Promise<Metadata> {
  const policy = await getPolicyPageBySlug(params.slug);
  if (!policy || !policy.isPublished) return { title: "Policy Not Found" };
  const isAr = params.locale === "ar";
  const title = isAr ? policy.titleAr : policy.titleEn;
  return {
    title,
    alternates: {
      canonical: absoluteUrl(isAr ? `/policies/${policy.slug}` : `/en/policies/${policy.slug}`),
      languages: {
        ar: absoluteUrl(`/policies/${policy.slug}`),
        en: absoluteUrl(`/en/policies/${policy.slug}`),
      },
    },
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
