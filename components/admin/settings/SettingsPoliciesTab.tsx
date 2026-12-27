"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ExternalLink, FileText, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { PolicyPageData, PolicySlug } from "@/lib/policies";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

const SLUG_LABELS: Record<PolicySlug, string> = {
  shipping: "Shipping Policy",
  returns: "Returns & Exchanges",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
};

export function SettingsPoliciesTab() {
  const { t } = useAdminLocale();
  const [policies, setPolicies] = useState<PolicyPageData[]>([]);
  const [activeSlug, setActiveSlug] = useState<PolicySlug>("shipping");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/policies")
      .then((r) => r.json())
      .then((rows) => {
        if (Array.isArray(rows)) setPolicies(rows);
      })
      .catch(() => toast.error(t("admin.toasts.policiesLoadFailed")))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = policies.find((p) => p.slug === activeSlug);

  const updateCurrent = (patch: Partial<PolicyPageData>) => {
    setPolicies((prev) =>
      prev.map((p) => (p.slug === activeSlug ? { ...p, ...patch } : p))
    );
  };

  const savePolicy = async () => {
    if (!current || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: current.slug,
          titleEn: current.titleEn,
          titleAr: current.titleAr,
          bodyEn: current.bodyEn,
          bodyAr: current.bodyAr,
          isPublished: current.isPublished,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || t("admin.toasts.policySaveFailed"));
        return;
      }
      toast.success(t("admin.toasts.policySaved", { name: SLUG_LABELS[current.slug] }));
    } catch {
      toast.error(t("admin.toasts.policySaveFailed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-blush/20" />;
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <FileText className="h-5 w-5 text-primary" />
            {t("admin.settings.policiesTab.title")}
          </h2>
          <p className="text-xs text-muted mt-0.5">
            {t("admin.settings.policiesTab.description")}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SLUG_LABELS) as PolicySlug[]).map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => setActiveSlug(slug)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                activeSlug === slug
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-ink/70 border-line hover:bg-blush/20"
              }`}
            >
              {t("admin.policies." + slug)}
            </button>
          ))}
        </div>
      </div>

      {current && (
        <div className="space-y-5">
          {!current.isPublished && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              <strong>{t("admin.settings.policiesTab.draftLabel")}</strong> {t("admin.settings.policiesTab.draftNotice")}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              {t("admin.settings.policiesTab.publicUrls")}{" "}
              <a
                href={`/policies/${current.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
              >
                /policies/{current.slug} <ExternalLink className="h-3 w-3" />
              </a>{" "}
              ·{" "}
              <a
                href={`/en/policies/${current.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
              >
                /en/policies/{current.slug} <ExternalLink className="h-3 w-3" />
              </a>
            </span>

            <label className="inline-flex items-center gap-2 font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={current.isPublished}
                onChange={(e) => updateCurrent({ isPublished: e.target.checked })}
                className="h-4 w-4 rounded border-line accent-primary"
              />
              {t("admin.settings.policiesTab.publishedOnStorefront")}
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t("admin.settings.policiesTab.englishTitle")}</Label>
              <Input
                value={current.titleEn}
                onChange={(e) => updateCurrent({ titleEn: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.settings.policiesTab.arabicTitle")}</Label>
              <Input
                dir="rtl"
                value={current.titleAr}
                onChange={(e) => updateCurrent({ titleAr: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t("admin.settings.policiesTab.englishBody")}</Label>
              <Textarea
                rows={12}
                value={current.bodyEn}
                onChange={(e) => updateCurrent({ bodyEn: e.target.value })}
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin.settings.policiesTab.arabicBody")}</Label>
              <Textarea
                rows={12}
                dir="rtl"
                value={current.bodyAr}
                onChange={(e) => updateCurrent({ bodyAr: e.target.value })}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={savePolicy} disabled={saving} className="gap-1.5">
              <Save className="h-4 w-4" />
              {saving ? t("admin.settings.policiesTab.saving") : t("admin.settings.policiesTab.savePolicy", { title: t("admin.policies." + current.slug) })}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
