"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { fetchJson, fetchList } from "@/lib/api-client";

interface RateRow {
  governorate: string;
  fee: number | null;
  isActive: boolean;
}

interface Draft {
  governorate: string;
  fee: string; // "" = no rate
  isActive: boolean;
}

function toDraft(r: RateRow): Draft {
  return { governorate: r.governorate, fee: r.fee === null ? "" : String(r.fee), isActive: r.isActive };
}

/** "" → null (no rate); invalid → undefined. */
function parseFee(value: string): number | null | undefined {
  const v = value.trim();
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return undefined;
  return Math.round(n * 100) / 100;
}

export default function AdminShippingPage() {
  const [saved, setSaved] = useState<Draft[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [bulk, setBulk] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    fetchList<RateRow>("/api/admin/shipping", "Failed to load shipping prices")
      .then((rows) => {
        const d = rows.map(toDraft);
        setSaved(d);
        setDrafts(d);
      })
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = (gov: string, patch: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d) => (d.governorate === gov ? { ...d, ...patch } : d)));

  const isDirty = (d: Draft) => {
    const s = saved.find((x) => x.governorate === d.governorate);
    return !s || s.fee.trim() !== d.fee.trim() || s.isActive !== d.isActive;
  };

  const dirtyCount = useMemo(
    () => drafts.filter(isDirty).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drafts, saved]
  );
  const invalid = drafts.filter((d) => parseFee(d.fee) === undefined);
  const configured = drafts.filter((d) => parseFee(d.fee) !== null && d.isActive).length;

  const applyBulk = (onlyEmpty: boolean) => {
    const fee = parseFee(bulk);
    if (fee === undefined || fee === null) {
      toast.error("Enter a valid price first");
      return;
    }
    setDrafts((prev) =>
      prev.map((d) =>
        onlyEmpty && d.fee.trim() !== "" ? d : { ...d, fee: String(fee), isActive: true }
      )
    );
  };

  const save = async () => {
    if (saving || invalid.length > 0) return;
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
              return { governorate: d.governorate, fee, isActive: fee === null ? false : d.isActive };
            }),
          }),
        },
        "Failed to save shipping prices"
      );
      toast.success("Shipping prices saved");
      load();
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
    <div className="mx-auto max-w-3xl pb-28">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold">Shipping prices</h1>
        <p className="mt-1 text-sm text-black/60">
          Set the delivery fee for each governorate. Customers see it when they pick their
          governorate at checkout and it is added to what they pay on delivery. A governorate
          that is switched off or left empty shows “fee confirmed after you order”.
        </p>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}{" "}
          <button className="font-semibold underline" onClick={load}>
            Try again
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-black/50">Loading…</p>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-cream-dark bg-white p-4">
            <div className="min-w-[140px] flex-1">
              <label htmlFor="bulk" className="mb-1 block text-xs font-medium text-black/60">
                Same price for many governorates
              </label>
              <Input
                id="bulk"
                inputMode="decimal"
                placeholder="e.g. 60"
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
              />
            </div>
            <Button type="button" variant="outline" onClick={() => applyBulk(true)}>
              Fill empty ones
            </Button>
            <Button type="button" variant="outline" onClick={() => applyBulk(false)}>
              Apply to all
            </Button>
          </div>

          <div className="mb-3 flex items-center justify-between gap-3">
            <Input
              className="max-w-xs"
              placeholder="Search governorate"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <p className="text-xs text-black/50">
              {configured} of {drafts.length} active
            </p>
          </div>

          <ul className="divide-y divide-cream-dark overflow-hidden rounded-lg border border-cream-dark bg-white">
            {visible.map((d) => {
              const bad = parseFee(d.fee) === undefined;
              const empty = d.fee.trim() === "";
              return (
                <li key={d.governorate} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {d.governorate}
                      {isDirty(d) && (
                        <span className="ml-2 text-[10px] font-semibold uppercase text-brown">
                          edited
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-black/50">
                      {empty
                        ? "No price — fee confirmed after order"
                        : d.isActive
                          ? "Shown to customers"
                          : "Hidden — fee confirmed after order"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Input
                      aria-label={`Shipping price for ${d.governorate}`}
                      inputMode="decimal"
                      className={`w-24 text-right ${bad ? "border-red-400" : ""}`}
                      placeholder="—"
                      value={d.fee}
                      onChange={(e) =>
                        update(d.governorate, {
                          fee: e.target.value,
                          isActive: e.target.value.trim() !== "" ? true : d.isActive,
                        })
                      }
                    />
                    <span className="text-xs text-black/50">EGP</span>
                  </div>
                  <Switch
                    aria-label={`Enable shipping price for ${d.governorate}`}
                    checked={d.isActive && !empty}
                    disabled={empty}
                    onCheckedChange={(v) => update(d.governorate, { isActive: v })}
                  />
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-black/50">No match</li>
            )}
          </ul>

          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-dark bg-white/95 px-4 py-3 backdrop-blur md:left-16 lg:left-64">
            <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
              <p className="text-sm text-black/60">
                {invalid.length > 0
                  ? `Fix ${invalid.length} invalid price${invalid.length > 1 ? "s" : ""}`
                  : dirtyCount > 0
                    ? `${dirtyCount} unsaved change${dirtyCount > 1 ? "s" : ""}`
                    : "All changes saved"}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={dirtyCount === 0 || saving}
                  onClick={() => setDrafts(saved)}
                >
                  Discard
                </Button>
                <Button type="button" disabled={dirtyCount === 0 || invalid.length > 0 || saving} onClick={save}>
                  {saving ? "Saving…" : "Save prices"}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
