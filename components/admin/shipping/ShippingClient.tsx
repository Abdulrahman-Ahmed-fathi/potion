"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { fetchJson, fetchList } from "@/lib/api-client";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { getGovernorateLabel } from "@/lib/i18n-content";

export interface RateRow {
  governorate: string;
  fee: number | null;
  minDays?: number | null;
  maxDays?: number | null;
  isActive: boolean;
}

export interface Draft {
  governorate: string;
  fee: string; // "" = no rate
  minDays: string;
  maxDays: string;
  isActive: boolean;
}

function toDraft(r: RateRow): Draft {
  return {
    governorate: r.governorate,
    fee: r.fee === null ? "" : String(r.fee),
    minDays: r.minDays !== null && r.minDays !== undefined ? String(r.minDays) : "",
    maxDays: r.maxDays !== null && r.maxDays !== undefined ? String(r.maxDays) : "",
    isActive: r.isActive,
  };
}

/** "" -> null (no rate); invalid -> undefined. */
function parseFee(value: string): number | null | undefined {
  const v = value.trim();
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return undefined;
  return Math.round(n * 100) / 100;
}

function parseDays(value: string): number | null | undefined {
  const v = value.trim();
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 60) return undefined;
  return n;
}

interface ShippingClientProps {
  initialRates: RateRow[];
}

export function ShippingClient({ initialRates }: ShippingClientProps) {
  const { t, locale } = useAdminLocale();
  const router = useRouter();
  const initialDrafts = useMemo(() => initialRates.map(toDraft), [initialRates]);
  const [saved, setSaved] = useState<Draft[]>(initialDrafts);
  const [drafts, setDrafts] = useState<Draft[]>(initialDrafts);
  const [selectedGovs, setSelectedGovs] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [bulk, setBulk] = useState("");
  const [query, setQuery] = useState("");

  const reload = () => {
    fetchList<RateRow>("/api/admin/shipping", "Failed to load shipping prices")
      .then((rows) => {
        const d = rows.map(toDraft);
        setSaved(d);
        setDrafts(d);
      })
      .catch(() => {});
    router.refresh();
  };

  const update = (gov: string, patch: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d) => (d.governorate === gov ? { ...d, ...patch } : d)));

  const isDirty = (d: Draft) => {
    const s = saved.find((x) => x.governorate === d.governorate);
    return (
      !s ||
      s.fee.trim() !== d.fee.trim() ||
      s.minDays.trim() !== d.minDays.trim() ||
      s.maxDays.trim() !== d.maxDays.trim() ||
      s.isActive !== d.isActive
    );
  };

  const dirtyCount = useMemo(
    () => drafts.filter(isDirty).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drafts, saved]
  );

  const invalid = drafts.filter((d) => {
    if (parseFee(d.fee) === undefined) return true;
    const min = parseDays(d.minDays);
    const max = parseDays(d.maxDays);
    if (min === undefined || max === undefined) return true;
    if (min !== null && max !== null && min > max) return true;
    return false;
  });

  const activeWithoutPrice = drafts.filter((d) => d.isActive && parseFee(d.fee) === null);
  const configured = drafts.filter((d) => parseFee(d.fee) !== null && d.isActive).length;

  const applyBulk = (mode: "empty" | "all" | "selected") => {
    const fee = parseFee(bulk);
    if (fee === undefined || fee === null) {
      toast.error("Enter a valid price first");
      return;
    }
    if (mode === "selected" && selectedGovs.size === 0) {
      toast.error("Select at least one governorate first");
      return;
    }
    setDrafts((prev) =>
      prev.map((d) => {
        if (mode === "empty" && d.fee.trim() !== "") return d;
        if (mode === "selected" && !selectedGovs.has(d.governorate)) return d;
        return { ...d, fee: String(fee), isActive: true };
      })
    );
  };

  const toggleSelect = (gov: string) => {
    const next = new Set(selectedGovs);
    if (next.has(gov)) next.delete(gov);
    else next.add(gov);
    setSelectedGovs(next);
  };

  const save = async () => {
    if (saving || invalid.length > 0) return;
    if (activeWithoutPrice.length > 0) {
      toast.error("Please enter a price for every active governorate or switch it off.");
      return;
    }
    setSaving(true);
    try {
      await fetchJson(
        "/api/admin/shipping",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rates: drafts.map((d) => {
              const fee = parseFee(d.fee) as number | null;
              const minDays = parseDays(d.minDays) ?? null;
              const maxDays = parseDays(d.maxDays) ?? null;
              return {
                governorate: d.governorate,
                fee,
                minDays,
                maxDays,
                isActive: fee === null ? false : d.isActive,
              };
            }),
          }),
        },
        "Failed to save shipping prices"
      );
      toast.success("Shipping prices saved");
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const visible = drafts.filter((d) =>
    d.governorate.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl pb-28">
      <div className="mb-6">
        <h1 className="font-sans text-2xl font-bold text-ink">{t("admin.crud.shippingTitle")}</h1>
        <p className="mt-1 text-sm text-muted">
          {locale === "ar" ? "حدد رسوم التوصيل والمدة المتوقعة بالأيام لكل محافظة." : "Set the delivery fee and optional estimated delivery days (min–max) for each governorate."}
        </p>
      </div>

      {activeWithoutPrice.length > 0 && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">
              {locale === "ar" ? `${activeWithoutPrice.length} محافظة نشطة بلا رسوم توصيل:` : `${activeWithoutPrice.length} active governorates have no price configured:`}
            </p>
            <p className="mt-0.5">
              {activeWithoutPrice.map((d) => getGovernorateLabel(d.governorate, locale)).join(locale === "ar" ? "، " : ", ")}. {locale === "ar" ? "أدخل الرسوم أو عطّل المحافظة قبل الحفظ." : "Enter a price or turn them off before saving."}
            </p>
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-end gap-2.5 rounded-xl border border-line bg-surface p-4 shadow-luxury-sm">
        <div className="min-w-[140px] flex-1">
          <label htmlFor="bulk" className="mb-1 block text-xs font-medium text-muted">
            {locale === "ar" ? "تطبيق السعر نفسه على المحافظات (جنيه)" : "Apply same price to governorates (EGP)"}
          </label>
          <Input
            id="bulk"
            inputMode="decimal"
            placeholder="e.g. 60"
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
            className="border-line bg-canvas text-ink"
          />
        </div>
        <Button type="button" variant="outline" className="border-line" onClick={() => applyBulk("selected")}>
          {locale === "ar" ? `تطبيق على المحدد (${selectedGovs.size})` : `Apply to selected (${selectedGovs.size})`}
        </Button>
        <Button type="button" variant="outline" className="border-line" onClick={() => applyBulk("empty")}>
          {locale === "ar" ? "ملء الرسوم الفارغة" : "Fill empty ones"}
        </Button>
        <Button type="button" variant="outline" className="border-line" onClick={() => applyBulk("all")}>
          {locale === "ar" ? "تطبيق على الكل" : "Apply to all"}
        </Button>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Input
          className="max-w-xs border-line bg-surface text-ink"
          placeholder={locale === "ar" ? "ابحث عن محافظة" : "Search governorate"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className="text-xs text-muted">
          {configured} of {drafts.length} active
        </p>
      </div>

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-luxury-sm">
        {visible.map((d) => {
          const badFee = parseFee(d.fee) === undefined;
          const min = parseDays(d.minDays);
          const max = parseDays(d.maxDays);
          const badDays = min === undefined || max === undefined || (min !== null && max !== null && min > max);
          const empty = d.fee.trim() === "";
          return (
            <li key={d.governorate} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                checked={selectedGovs.has(d.governorate)}
                onChange={() => toggleSelect(d.governorate)}
                aria-label={`Select ${d.governorate}`}
                className="h-4 w-4 rounded border-line accent-primary"
              />
              <div className="min-w-[140px] flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {getGovernorateLabel(d.governorate, locale)}
                  {isDirty(d) && (
                    <span className="ms-2 text-[10px] font-semibold uppercase text-primary">
                      {locale === "ar" ? "معدّل" : "edited"}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {empty && d.isActive
                    ? (locale === "ar" ? "نشطة بلا رسوم، أدخل رسوم التوصيل" : "Active with no price — enter a price")
                    : empty
                      ? (locale === "ar" ? "بلا رسوم، غير متاحة عند إتمام الطلب" : "No price — unavailable at checkout")
                      : d.isActive
                        ? (locale === "ar" ? "ظاهرة للعملاء" : "Shown to customers")
                        : (locale === "ar" ? "مخفية" : "Hidden")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Input
                  aria-label={`Min days for ${d.governorate}`}
                  inputMode="numeric"
                  className={`w-14 text-center border-line bg-canvas text-ink ${badDays ? "border-red-400" : ""}`}
                  placeholder={locale === "ar" ? "الأدنى" : "Min"}
                  value={d.minDays}
                  onChange={(e) => update(d.governorate, { minDays: e.target.value })}
                />
                <span className="text-xs text-muted">–</span>
                <Input
                  aria-label={`Max days for ${d.governorate}`}
                  inputMode="numeric"
                  className={`w-14 text-center border-line bg-canvas text-ink ${badDays ? "border-red-400" : ""}`}
                  placeholder={locale === "ar" ? "الأقصى" : "Max"}
                  value={d.maxDays}
                  onChange={(e) => update(d.governorate, { maxDays: e.target.value })}
                />
                <span className="text-xs text-muted me-2">{locale === "ar" ? "أيام" : "days"}</span>
              </div>
              <div className="flex items-center gap-1">
                <Input
                  aria-label={`Shipping price for ${d.governorate}`}
                  inputMode="decimal"
                  className={`w-24 text-end border-line bg-canvas text-ink ${badFee ? "border-red-400" : ""}`}
                  placeholder="—"
                  value={d.fee}
                  onChange={(e) =>
                    update(d.governorate, {
                      fee: e.target.value,
                      isActive: e.target.value.trim() !== "" ? true : d.isActive,
                    })
                  }
                />
                <span className="text-xs text-muted">EGP</span>
              </div>
              <Switch
                aria-label={`Enable shipping price for ${d.governorate}`}
                checked={d.isActive}
                onCheckedChange={(v) => update(d.governorate, { isActive: v })}
              />
            </li>
          );
        })}
        {visible.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-muted">{t("admin.crud.noMatch")}</li>
        )}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur md:start-16 lg:start-64">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {invalid.length > 0
              ? `Fix ${invalid.length} invalid row${invalid.length > 1 ? "s" : ""}`
              : activeWithoutPrice.length > 0
                ? `${activeWithoutPrice.length} active governorate missing price`
                : dirtyCount > 0
                  ? `${dirtyCount} unsaved change${dirtyCount > 1 ? "s" : ""}`
                  : "All changes saved"}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-line"
              disabled={dirtyCount === 0 || saving}
              onClick={() => setDrafts(saved)}
            >
              Discard
            </Button>
            <Button
              type="button"
              className="bg-primary text-white hover:bg-primary-hover"
              disabled={dirtyCount === 0 || invalid.length > 0 || activeWithoutPrice.length > 0 || saving}
              onClick={save}
            >
              {saving ? "Saving…" : "Save prices"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
