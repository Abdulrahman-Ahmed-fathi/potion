"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Layout,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ShieldCheck,
  Save,
  Package,
  Palette,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { fetchJson, fetchList } from "@/lib/api-client";
import { SettingsEmailsTab } from "@/components/admin/settings/SettingsEmailsTab";
import { SettingsPoliciesTab } from "@/components/admin/settings/SettingsPoliciesTab";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { ExternalLink, CheckCircle2 } from "lucide-react";

interface TrustItem {
  title: string;
  description: string;
}

interface MapLocation {
  id: string;
  name: string;
  address: string;
  addressAr: string;
  lat: number;
  lng: number;
}

interface SettingsForm {
  storeName: string;
  storeNameAr: string;
  tagline: string;
  taglineAr: string;
  phone: string;
  email: string;
  address: string;
  addressAr: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  aboutText: string;
  aboutTextAr: string;
  heroTitle: string;
  heroTitleAr: string;
  heroSubtitle: string;
  heroSubtitleAr: string;
  heroImageUrl: string;
  logoUrl: string;
  logoLightUrl: string;
  logoWidth: number | null;
  logoHeight: number | null;
  faviconUrl: string;
  showWhatsAppButton: boolean;
  sendStatusEmails: boolean;
  enableDeliverySheet: boolean;
  ownerNotificationEmail: string;

  // Homepage content control
  heroPrimaryCtaText: string;
  heroPrimaryCtaTextAr: string;
  heroPrimaryCtaLink: string;
  heroSecondaryCtaText: string;
  heroSecondaryCtaTextAr: string;
  heroSecondaryCtaLink: string;
  trustStripItems: TrustItem[];
  homepageSections: string[];
  featuredBundleIds: string[];
  featuredCategoryIds: string[];
  featuredBrandIds: string[];
  brandStoryTitle: string;
  brandStoryTitleAr: string;
  brandStoryText: string;
  brandStoryTextAr: string;

  // About & locations
  aboutHeroImageUrl: string;
  aboutGalleryImages: string[];
  showAboutGallerySection: boolean;
  showMapSection: boolean;
  mapLocations: MapLocation[];
}

const SECTION_ID_ALIASES: Record<string, string> = {
  trust: "trust_strip",
  shopByType: "shop_by_type",
  potionStory: "potion_line",
  featuredBundles: "featured_bundles",
  partnerBrands: "partner_brands",
  bestSellers: "best_sellers",
  newArrivals: "best_sellers",
  promiseFaq: "faq",
};

function normalizeSectionId(id: string): string {
  return SECTION_ID_ALIASES[id] || id;
}

const DEFAULT_SECTIONS = [
  { id: "hero", label: "Hero Banner" },
  { id: "trust_strip", label: "Trust Strip (Cash on delivery, Delivery info)" },
  { id: "shop_by_type", label: "Shop by Product Type (Perfumes, Skincare, Haircare, Body care)" },
  { id: "potion_line", label: "POTION House Collection & Brand Story" },
  { id: "featured_bundles", label: "Featured Bundles & Savings" },
  { id: "partner_brands", label: "Original Partner Brands Grid" },
  { id: "best_sellers", label: "Best Sellers & Curated Picks" },
  { id: "faq", label: "Quality Promise & Authenticity FAQ" },
];

const DEFAULT_TRUST_ITEMS: TrustItem[] = [
  { title: "Cash on Delivery", description: "Pay when your package arrives at your doorstep" },
  { title: "Delivery to All Governorates", description: "Shipping calculated per governorate at checkout" },
  { title: "100% Authentic & Original", description: "All house products & partner fragrances are genuine" },
  { title: "Live Order Tracking", description: "Track your shipment with your phone & order number" },
];

interface BundleOption {
  id: string;
  name: string;
  price?: number;
}

interface BrandOption {
  id: string;
  name: string;
  isOwn: boolean;
}

export default function AdminSettingsPage() {
  const { t, locale } = useAdminLocale();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<"brand" | "contact" | "homepage" | "emails" | "policies">("brand");
  const [savedBanner, setSavedBanner] = useState(false);

  // Available options for featured pickers
  const [bundles, setBundles] = useState<BundleOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);

  const [form, setForm] = useState<SettingsForm>({
    storeName: "POTION",
    storeNameAr: "",
    tagline: "",
    taglineAr: "",
    phone: "",
    email: "",
    address: "",
    addressAr: "",
    instagram: "",
    facebook: "",
    whatsapp: "",
    aboutText: "",
    aboutTextAr: "",
    heroTitle: "Welcome to POTION",
    heroTitleAr: "",
    heroSubtitle: "",
    heroSubtitleAr: "",
    heroImageUrl: "",
    logoUrl: "/potion-logo.png",
    logoLightUrl: "/potion-logo-light.png",
    logoWidth: 1024,
    logoHeight: 372,
    faviconUrl: "",
    showWhatsAppButton: true,
    sendStatusEmails: true,
    enableDeliverySheet: false,
    ownerNotificationEmail: "",
    heroPrimaryCtaText: "Shop Products",
    heroPrimaryCtaTextAr: "",
    heroPrimaryCtaLink: "/products",
    heroSecondaryCtaText: "View Bundles",
    heroSecondaryCtaTextAr: "",
    heroSecondaryCtaLink: "/bundles",
    trustStripItems: DEFAULT_TRUST_ITEMS,
    homepageSections: DEFAULT_SECTIONS.map((s) => s.id),
    featuredBundleIds: [],
    featuredCategoryIds: [],
    featuredBrandIds: [],
    brandStoryTitle: "The POTION Story",
    brandStoryTitleAr: "",
    brandStoryText: "",
    brandStoryTextAr: "",
    aboutHeroImageUrl: "",
    aboutGalleryImages: [],
    showAboutGallerySection: true,
    showMapSection: true,
    mapLocations: [],
  });

  useEffect(() => {
    Promise.all([
      fetchJson<SettingsForm>("/api/admin/settings", undefined, "Failed to load settings"),
      fetchList<BundleOption>("/api/admin/products?type=BUNDLE", "Bundles").catch(() => []),
      fetchList<BrandOption>("/api/admin/brands", "Brands").catch(() => []),
    ])
      .then(([settingsData, bundlesData, brandsData]) => {
        setBundles(bundlesData);
        setBrands(brandsData);

        const rawSections =
          Array.isArray(settingsData.homepageSections) && settingsData.homepageSections.length > 0
            ? settingsData.homepageSections
            : DEFAULT_SECTIONS.map((s) => s.id);

        const currentSections: string[] = [];
        for (const s of rawSections) {
          const normalized = normalizeSectionId(s);
          if (!currentSections.includes(normalized)) {
            currentSections.push(normalized);
          }
        }

        const currentTrustItems =
          Array.isArray(settingsData.trustStripItems) && settingsData.trustStripItems.length > 0
            ? settingsData.trustStripItems
            : DEFAULT_TRUST_ITEMS;

        setForm({
          ...settingsData,
          logoUrl: settingsData.logoUrl || "/potion-logo.png",
          logoLightUrl: settingsData.logoLightUrl || "/potion-logo-light.png",
          logoWidth: settingsData.logoWidth || 1024,
          logoHeight: settingsData.logoHeight || 372,
          faviconUrl: settingsData.faviconUrl || "",
          showWhatsAppButton: settingsData.showWhatsAppButton ?? true,
          sendStatusEmails: settingsData.sendStatusEmails ?? true,
          enableDeliverySheet: settingsData.enableDeliverySheet ?? false,
          ownerNotificationEmail: settingsData.ownerNotificationEmail || "",
          aboutHeroImageUrl: settingsData.aboutHeroImageUrl || "",
          aboutGalleryImages: Array.isArray(settingsData.aboutGalleryImages)
            ? settingsData.aboutGalleryImages
            : [],
          showAboutGallerySection: settingsData.showAboutGallerySection ?? true,
          showMapSection: settingsData.showMapSection ?? true,
          mapLocations: Array.isArray(settingsData.mapLocations) ? settingsData.mapLocations : [],
          homepageSections: currentSections,
          trustStripItems: currentTrustItems,
          heroPrimaryCtaText: settingsData.heroPrimaryCtaText || "Shop Products",
          heroPrimaryCtaLink: settingsData.heroPrimaryCtaLink || "/products",
          heroSecondaryCtaText: settingsData.heroSecondaryCtaText || "View Bundles",
          heroSecondaryCtaLink: settingsData.heroSecondaryCtaLink || "/bundles",
          brandStoryTitle: settingsData.brandStoryTitle || "The POTION Story",
          brandStoryText: settingsData.brandStoryText || "",
          brandStoryTitleAr: settingsData.brandStoryTitleAr || "",
          brandStoryTextAr: settingsData.brandStoryTextAr || "",
          storeNameAr: settingsData.storeNameAr || "",
          taglineAr: settingsData.taglineAr || "",
          addressAr: settingsData.addressAr || "",
          aboutTextAr: settingsData.aboutTextAr || "",
          heroTitleAr: settingsData.heroTitleAr || "",
          heroSubtitleAr: settingsData.heroSubtitleAr || "",
          heroPrimaryCtaTextAr: settingsData.heroPrimaryCtaTextAr || "",
          heroSecondaryCtaTextAr: settingsData.heroSecondaryCtaTextAr || "",
          featuredBundleIds: Array.isArray(settingsData.featuredBundleIds)
            ? settingsData.featuredBundleIds
            : [],
          featuredCategoryIds: Array.isArray(settingsData.featuredCategoryIds)
            ? settingsData.featuredCategoryIds
            : [],
          featuredBrandIds: Array.isArray(settingsData.featuredBrandIds)
            ? settingsData.featuredBrandIds
            : [],
        });
        setLoading(false);
      })
      .catch((e: Error) => {
        setLoadError(e.message);
        setLoading(false);
      });
  }, []);

  const update = <K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  // Section Order Management
  const moveSection = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= form.homepageSections.length) return;
    const next = [...form.homepageSections];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    update("homepageSections", next);
  };

  const toggleSection = (id: string) => {
    const canonical = normalizeSectionId(id);
    const exists = form.homepageSections.map(normalizeSectionId).includes(canonical);
    let next: string[];
    if (exists) {
      next = form.homepageSections.filter((s) => normalizeSectionId(s) !== canonical);
    } else {
      if (canonical === "hero") {
        next = [canonical, ...form.homepageSections.filter((s) => normalizeSectionId(s) !== "hero")];
      } else {
        next = [...form.homepageSections, canonical];
      }
    }
    update("homepageSections", next);
  };

  // Trust items management
  const updateTrustItem = (index: number, patch: Partial<TrustItem>) => {
    const next = form.trustStripItems.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    update("trustStripItems", next);
  };

  const addTrustItem = () => {
    update("trustStripItems", [
      ...form.trustStripItems,
      { title: "New Guarantee", description: "Details about this customer guarantee" },
    ]);
  };

  const removeTrustItem = (index: number) => {
    update(
      "trustStripItems",
      form.trustStripItems.filter((_, i) => i !== index)
    );
  };

  const save = async () => {
    setSaving(true);
    try {
      await fetchJson(
        "/api/admin/settings",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
        "Failed to save settings"
      );
      toast.success(t("admin.toasts.settingsSaved"));
      setIsDirty(false);
      setSavedBanner(true);
    } catch (err: unknown) {
      toast.error((err as Error).message || t("admin.toasts.settingsSaveFailed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-blush/30" />;
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-luxury">
        <p className="text-red-600">{loadError}</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-sans font-bold text-black">{t("admin.crud.settingsTitle")}</h1>
          <p className="text-xs text-black/60 mt-0.5">
            {locale === "ar" ? "تحكم في هوية المتجر وتخطيط الصفحة الرئيسية واللافتات والمجموعات والسياسات." : "Control brand identity, homepage layout, hero banners, curated collections, and store policy."}
          </p>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-blush/20"
        >
          {t("admin.settings.previewStore")} <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {t("admin.settings.refreshed")}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        {(
          [
            { id: "brand", label: locale === "ar" ? "الماركة" : "Brand" },
            { id: "contact", label: locale === "ar" ? "التواصل" : "Contact" },
            { id: "homepage", label: locale === "ar" ? "الصفحة الرئيسية" : "Homepage" },
            { id: "emails", label: locale === "ar" ? "البريد الإلكتروني" : "Emails" },
            { id: "policies", label: locale === "ar" ? "السياسات" : "Policies" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
              activeTab === tab.id
                ? "bg-primary text-white border-primary"
                : "bg-white text-ink/75 border-line hover:bg-blush/20"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={activeTab === "homepage" ? "space-y-8" : "hidden"}>
      {/* 1. HOMEPAGE SECTION ORDER & VISIBILITY */}
      <section className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <div className="border-b border-line pb-3">
          <h2 className="text-base font-bold text-black font-sans font-bold flex items-center gap-2">
            <Layout className="h-5 w-5 text-primary" />
            Homepage Section Order & Display
          </h2>
          <p className="text-xs text-black/60 mt-0.5">
            Choose which sections appear on the storefront homepage and arrange their vertical order.
          </p>
        </div>

        <div className="space-y-2">
          {form.homepageSections.map((secId, idx) => {
            const canonicalId = normalizeSectionId(secId);
            const secMeta = DEFAULT_SECTIONS.find((s) => s.id === canonicalId) || {
              id: canonicalId,
              label: canonicalId,
            };
            return (
              <div
                key={secId}
                className="flex items-center justify-between p-3.5 rounded-xl border border-line bg-canvas/20 hover:bg-canvas/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, "up")}
                      disabled={idx === 0}
                      className="text-black/30 hover:text-black disabled:opacity-20 p-0.5"
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, "down")}
                      disabled={idx === form.homepageSections.length - 1}
                      className="text-black/30 hover:text-black disabled:opacity-20 p-0.5"
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div>
                    <span className="text-xs font-mono text-black/40 me-2">#{idx + 1}</span>
                    <span className="text-sm font-semibold text-black">{secMeta.label}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    checked={true}
                    onCheckedChange={() => toggleSection(secId)}
                    aria-label={`Toggle section ${secMeta.label}`}
                  />
                  <span className="text-xs text-black/60">{t("admin.crud.visible")}</span>
                </div>
              </div>
            );
          })}

          {/* Any disabled sections */}
          {DEFAULT_SECTIONS.filter((s) => !form.homepageSections.map(normalizeSectionId).includes(s.id)).map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between p-3.5 rounded-xl border border-dashed border-line bg-black/5 opacity-60"
            >
              <span className="text-sm font-medium text-black/60 line-through">{s.label}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toggleSection(s.id)}
                className="h-7 text-xs"
              >
                Enable Section
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* 2. HERO BANNER & CALLS TO ACTION */}
      <section className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <div className="border-b border-line pb-3">
          <h2 className="text-base font-bold text-black font-sans font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Hero Banner & Call to Actions
          </h2>
          <p className="text-xs text-black/60 mt-0.5">
            Main storefront greeting, brand positioning headline, and primary buttons.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <Label>Hero Headline (English)</Label>
            <Input
              value={form.heroTitle}
              onChange={(e) => update("heroTitle", e.target.value)}
              placeholder="e.g. Mastercrafted Perfumes & Care"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <Label>Hero Subtitle / Description (English)</Label>
            <Input
              dir="rtl"
              value={form.heroTitleAr}
              onChange={(e) => update("heroTitleAr", e.target.value)}
              placeholder="العنوان الرئيسي (العربية)"
              className="mb-2"
            />
            <Input
              value={form.heroSubtitle}
              onChange={(e) => update("heroSubtitle", e.target.value)}
              placeholder="e.g. Original partner fragrances and our exclusive house-manufactured collection."
            />
          </div>

          <div className="space-y-1.5">
            <Label>Primary Button Text (English)</Label>
            <Input
              dir="rtl"
              value={form.heroSubtitleAr}
              onChange={(e) => update("heroSubtitleAr", e.target.value)}
              placeholder="الوصف الرئيسي (العربية)"
              className="mb-2"
            />
            <Input
              value={form.heroPrimaryCtaText}
              onChange={(e) => update("heroPrimaryCtaText", e.target.value)}
              placeholder="Shop Products"
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("admin.crud.primaryButtonLink")}</Label>
            <Input
              dir="rtl"
              value={form.heroPrimaryCtaTextAr}
              onChange={(e) => update("heroPrimaryCtaTextAr", e.target.value)}
              placeholder="نص الزر الأساسي (العربية)"
              className="mb-2"
            />
            <Input
              value={form.heroPrimaryCtaLink}
              onChange={(e) => update("heroPrimaryCtaLink", e.target.value)}
              placeholder="/products"
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("admin.crud.secondaryButtonText")}</Label>
            <Input
              value={form.heroSecondaryCtaText}
              onChange={(e) => update("heroSecondaryCtaText", e.target.value)}
              placeholder="View Bundles"
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("admin.crud.secondaryButtonLink")}</Label>
            <Input
              dir="rtl"
              value={form.heroSecondaryCtaTextAr}
              onChange={(e) => update("heroSecondaryCtaTextAr", e.target.value)}
              placeholder="نص الزر الثانوي (العربية)"
              className="mb-2"
            />
            <Input
              value={form.heroSecondaryCtaLink}
              onChange={(e) => update("heroSecondaryCtaLink", e.target.value)}
              placeholder="/bundles"
            />
          </div>

          <div className="md:col-span-2 space-y-2 pt-2">
            <ImageUpload
              label="Hero Background Photography"
              value={form.heroImageUrl}
              onChange={(path) => update("heroImageUrl", path)}
              aspectClass="aspect-[16/9] w-full max-w-md"
            />
          </div>
        </div>
      </section>

      {/* 3. TRUST STRIP EDITOR */}
      <section className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <div className="border-b border-line pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-black font-sans font-bold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Trust Strip Guarantees
            </h2>
            <p className="text-xs text-black/60 mt-0.5">
              Highlight Cash on Delivery, Governorates shipping, and authenticity.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addTrustItem}
            className="gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Guarantee
          </Button>
        </div>

        <div className="space-y-3">
          {form.trustStripItems.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-line bg-canvas/20 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              <div className="md:col-span-4 space-y-1">
                <Label className="text-xs text-black/60">{t("admin.crud.titleField")}</Label>
                <Input
                  value={item.title}
                  onChange={(e) => updateTrustItem(idx, { title: e.target.value })}
                  placeholder="e.g. Cash on Delivery"
                  className="bg-white text-xs h-8"
                />
              </div>

              <div className="md:col-span-7 space-y-1">
                <Label className="text-xs text-black/60">{t("admin.crud.descriptionField")}</Label>
                <Input
                  value={item.description}
                  onChange={(e) => updateTrustItem(idx, { description: e.target.value })}
                  placeholder="e.g. Pay when your order arrives"
                  className="bg-white text-xs h-8"
                />
              </div>

              <div className="md:col-span-1 flex justify-end pt-3 md:pt-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeTrustItem(idx)}
                  className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FEATURED COLLECTIONS & BUNDLES PICKER */}
      <section className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <div className="border-b border-line pb-3">
          <h2 className="text-base font-bold text-black font-sans font-bold flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Curated Collections & Featured Bundles
          </h2>
          <p className="text-xs text-black/60 mt-0.5">
            Select specific bundles and brands to feature prominently on the storefront homepage.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <Label className="text-xs font-bold text-black uppercase tracking-wider">
              Featured Bundles ({form.featuredBundleIds.length} selected)
            </Label>
            <p className="text-xs text-black/50 mb-2">
              If none are explicitly checked, the newest active bundles appear automatically.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto p-2 border border-line rounded-xl bg-canvas/10">
              {bundles.length === 0 ? (
                <p className="text-xs text-black/40 col-span-3 text-center py-4">
                  No bundles created yet. Go to Products → Add Product → Select &quot;Bundle&quot;.
                </p>
              ) : (
                bundles.map((b) => {
                  const isChecked = form.featuredBundleIds.includes(b.id);
                  return (
                    <label
                      key={b.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? "border-line bg-primary/10 font-semibold"
                          : "border-line bg-white hover:bg-canvas/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...form.featuredBundleIds, b.id]
                            : form.featuredBundleIds.filter((id) => id !== b.id);
                          update("featuredBundleIds", next);
                        }}
                        className="rounded border-stone-300 text-primary focus:ring-gold"
                      />
                      <span className="truncate">{b.name}</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <Label className="text-xs font-bold text-black uppercase tracking-wider">
              Featured Partner Brands ({form.featuredBrandIds.length} selected)
            </Label>
            <p className="text-xs text-black/50 mb-2">
              Original partner brands shown in the homepage brand logo carousel.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 p-2 border border-line rounded-xl bg-canvas/10">
              {brands
                .filter((b) => !b.isOwn)
                .map((b) => {
                  const isChecked = form.featuredBrandIds.includes(b.id);
                  return (
                    <label
                      key={b.id}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? "border-line bg-primary/10 font-semibold"
                          : "border-line bg-white hover:bg-canvas/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...form.featuredBrandIds, b.id]
                            : form.featuredBrandIds.filter((id) => id !== b.id);
                          update("featuredBrandIds", next);
                        }}
                        className="rounded border-stone-300 text-primary focus:ring-gold"
                      />
                      <span className="truncate">{b.name}</span>
                    </label>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* 5. BRAND STORY */}
      <section className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <h2 className="text-base font-bold text-black font-sans font-bold">{t("admin.crud.brandStorySection")}</h2>
        <div className="space-y-3">
          <div>
            <Label>Brand Story Heading (English)</Label>
            <Input
              value={form.brandStoryTitle}
              onChange={(e) => update("brandStoryTitle", e.target.value)}
              placeholder="e.g. Crafted in Egypt with Global Standards"
              className="mt-1"
            />
          </div>
          <div>
            <Label>Brand Story Prose (English)</Label>
            <Input
              dir="rtl"
              value={form.brandStoryTitleAr}
              onChange={(e) => update("brandStoryTitleAr", e.target.value)}
              placeholder="عنوان قصة العلامة (العربية)"
              className="mb-2"
            />
            <Textarea
              rows={4}
              value={form.brandStoryText}
              onChange={(e) => update("brandStoryText", e.target.value)}
              placeholder="Explain POTION's manufacturing promise, olfactory mastery, and original partner offerings…"
              className="mt-1"
            />
          </div>
        </div>
      </section>

      {/* 6. BRAND IDENTITY & LOGOS */}
      </div>
      <div className={activeTab === "brand" ? "space-y-8" : "hidden"}>
      <section className="space-y-6 rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <div className="border-b border-line pb-3">
          <h2 className="text-base font-bold text-ink flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Brand Identity & Logos
          </h2>
          <p className="text-xs text-muted mt-0.5">
            Manage your official brand logo, optional light logo for dark backgrounds (footer, admin sidebar), and favicon. Updates reflect storefront-wide immediately upon saving.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Main Logo */}
          <div className="space-y-2">
            <ImageUpload
              label="Primary Logo (Header & Storefront)"
              value={form.logoUrl}
              onChange={(path) => update("logoUrl", path)}
              onUploadSuccess={({ path, width, height }) => {
                update("logoUrl", path);
                if (width) update("logoWidth", width);
                if (height) update("logoHeight", height);
              }}
              helperText="Recommended transparent PNG or WebP, at least 600 px wide. Max 4MB. SVG uploads are blocked for security."
              aspectClass="aspect-[2.75/1] w-48 bg-white"
              imageClassName="object-contain p-2"
              accept="image/png,image/webp,image/jpeg"
            />
          </div>

          {/* Light Logo */}
          <div className="space-y-2">
            <ImageUpload
              label="Light Logo (Footer & Admin Sidebar)"
              value={form.logoLightUrl}
              onChange={(path) => update("logoLightUrl", path)}
              helperText="White/light monochrome version for burgundy backgrounds. If omitted, primary logo on a light badge is shown."
              aspectClass="aspect-[2.75/1] w-48 bg-burgundy"
              imageClassName="object-contain p-2"
              accept="image/png,image/webp,image/jpeg"
            />
          </div>
        </div>

        {/* Favicon */}
        <div className="pt-2">
          <ImageUpload
            label="Favicon (Browser Tab Icon - Optional)"
            value={form.faviconUrl}
            onChange={(path) => update("faviconUrl", path)}
            helperText="Square 32x32 or 64x64 PNG or WebP icon. Max 4MB."
            aspectClass="aspect-square w-16 bg-white"
            imageClassName="object-contain p-1"
            accept="image/png,image/webp,image/jpeg,image/x-icon"
          />
        </div>

        {/* Live Previews */}
        <div className="border-t border-line pt-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Live Logo Previews
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* White surface preview */}
            <div className="p-4 rounded-xl border border-line bg-surface text-center space-y-2">
              <span className="text-[11px] font-medium text-muted block">Light Surface / Header</span>
              <div className="h-16 flex items-center justify-center bg-white rounded-lg border border-line/50 px-3">
                <BrandLogo
                  logoUrl={form.logoUrl}
                  logoWidth={form.logoWidth}
                  logoHeight={form.logoHeight}
                  asLink={false}
                  size="header"
                />
              </div>
            </div>

            {/* Burgundy background preview */}
            <div className="p-4 rounded-xl border border-line bg-surface text-center space-y-2">
              <span className="text-[11px] font-medium text-muted block">{t("admin.crud.burgundyFooter")}</span>
              <div className="h-16 flex items-center justify-center bg-burgundy rounded-lg px-3">
                <BrandLogo
                  variant="footer"
                  logoUrl={form.logoUrl}
                  logoLightUrl={form.logoLightUrl}
                  logoWidth={form.logoWidth}
                  logoHeight={form.logoHeight}
                  asLink={false}
                  size="footer"
                />
              </div>
            </div>

            {/* Mobile Header Preview */}
            <div className="p-4 rounded-xl border border-line bg-surface text-center space-y-2">
              <span className="text-[11px] font-medium text-muted flex items-center justify-center gap-1">
                <Smartphone className="h-3.5 w-3.5" /> Mobile Header (~390px)
              </span>
              <div className="h-16 flex items-center justify-between bg-canvas rounded-lg border border-line px-3 shadow-xs">
                <div className="w-5 h-4 flex flex-col justify-between">
                  <span className="w-full h-0.5 bg-ink rounded"></span>
                  <span className="w-full h-0.5 bg-ink rounded"></span>
                  <span className="w-full h-0.5 bg-ink rounded"></span>
                </div>
                <BrandLogo
                  logoUrl={form.logoUrl}
                  logoWidth={form.logoWidth}
                  logoHeight={form.logoHeight}
                  asLink={false}
                  size="header"
                />
                <div className="relative">
                  <div className="w-5 h-5 rounded-full border border-ink flex items-center justify-center text-[10px] font-bold">
                    0
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      </div>
      <div className={activeTab === "contact" ? "space-y-8" : "hidden"}>
      {/* 7. GENERAL IDENTITY & CONTACT */}
      <section className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-luxury">
        <h2 className="text-base font-bold text-black font-sans font-bold">Store Identity & Contact</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label>Store Name (English)</Label>
            <Input
              value={form.storeName}
              onChange={(e) => update("storeName", e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>{t("admin.crud.tagline")}</Label>
            <Input
              value={form.tagline}
              onChange={(e) => update("tagline", e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>{t("admin.crud.contactPhone")}</Label>
            <Input
              dir="rtl"
              value={form.storeNameAr}
              onChange={(e) => update("storeNameAr", e.target.value)}
              placeholder="اسم المتجر (العربية)"
              className="mb-2"
            />
            <Input
              dir="rtl"
              value={form.taglineAr}
              onChange={(e) => update("taglineAr", e.target.value)}
              placeholder="الشعار اللفظي (العربية)"
              className="mb-2"
            />
            <Input
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label>{t("admin.crud.contactEmail")}</Label>
            <Input
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="mt-1"
            />
          </div>
          <div className="md:col-span-2">
            <Label>WhatsApp Number (digits with country code, e.g. 2010...)</Label>
            <Input
              value={form.whatsapp}
              onChange={(e) => update("whatsapp", e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </section>

      </div>
      <div className={activeTab === "emails" ? "space-y-8" : "hidden"}>
        <SettingsEmailsTab
          ownerNotificationEmail={form.ownerNotificationEmail}
          sendStatusEmails={form.sendStatusEmails}
          enableDeliverySheet={form.enableDeliverySheet}
          onChangeOwnerEmail={(v) => update("ownerNotificationEmail", v)}
          onChangeSendStatusEmails={(v) => update("sendStatusEmails", v)}
          onChangeEnableDeliverySheet={(v) => update("enableDeliverySheet", v)}
        />
      </div>
      <div className={activeTab === "policies" ? "space-y-8" : "hidden"}>
        <SettingsPoliciesTab />
      </div>

      {/* Sticky Bottom Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:start-16 lg:start-64">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <p className="text-xs text-black/60">
            {isDirty ? (
              <span className="font-semibold text-amber-700">{t("admin.crud.unsavedChanges")}</span>
            ) : (
              "All settings saved and applied to storefront"
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || saving}
              onClick={() => window.location.reload()}
            >
              Discard
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={save}
              className="bg-primary text-primary font-bold hover:bg-primary-hover shadow-luxury-sm gap-1.5"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Save Settings"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
