"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { formatI18nDateTime } from "@/lib/i18n/format";
import type { AppLocale } from "@/i18n/routing";

interface ActivityItem {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

interface ActivityPageData {
  items: ActivityItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function ActivityClient({
  initialData,
  uiLocale,
}: {
  initialData: ActivityPageData;
  uiLocale: AppLocale;
}) {
  const t = getAdminTranslator(uiLocale);
  const [data, setData] = useState<ActivityPageData>(initialData);
  const [actor, setActor] = useState("");
  const [entityType, setEntityType] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchPage(nextPage: number, overrides?: { clear?: boolean }) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage), pageSize: "25" });
      if (!overrides?.clear) {
        if (actor.trim()) params.set("actor", actor.trim());
        if (entityType !== "ALL") params.set("entityType", entityType);
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }
      const res = await fetch(`/api/admin/activity?${params.toString()}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("admin.activity.title")}</h1>
        <p className="text-sm text-muted">{t("admin.activity.subtitle")}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-surface p-4">
        <Input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder={t("admin.activity.filterActor")}
          className="w-56"
          dir="ltr"
        />
        <select
          aria-label={t("admin.activity.filterEntity")}
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
        >
          <option value="ALL">{t("admin.activity.filterEntity")}</option>
          <option value="AdminUser">{t("admin.activity.entity.AdminUser")}</option>
          <option value="Product">{t("admin.activity.entity.Product")}</option>
          <option value="Bundle">{t("admin.activity.entity.Bundle")}</option>
          <option value="Brand">{t("admin.activity.entity.Brand")}</option>
          <option value="Category">{t("admin.activity.entity.Category")}</option>
          <option value="Order">{t("admin.activity.entity.Order")}</option>
          <option value="ShippingRate">{t("admin.activity.entity.ShippingRate")}</option>
          <option value="SiteSettings">{t("admin.activity.entity.SiteSettings")}</option>
          <option value="ContactMessage">{t("admin.activity.entity.ContactMessage")}</option>
        </select>
        <div className="flex items-center gap-2">
          <Input type="date" aria-label={t("admin.activity.fromDate")} value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
          <Input type="date" aria-label={t("admin.activity.toDate")} value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
        </div>
        <Button onClick={() => fetchPage(1)} disabled={loading}>
          {t("admin.activity.apply")}
        </Button>
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => {
            setActor("");
            setEntityType("ALL");
            setFrom("");
            setTo("");
            void fetchPage(1, { clear: true });
          }}
        >
          {t("admin.activity.clear")}
        </Button>
      </div>

      <div tabIndex={0} role="region" aria-label={t("admin.activity.title")} className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-canvas/60 text-xs text-muted text-badge">
            <tr>
              <th className="px-4 py-3 text-start">{t("admin.activity.when")}</th>
              <th className="px-4 py-3 text-start">{t("admin.activity.actor")}</th>
              <th className="px-4 py-3 text-start">{t("admin.activity.action")}</th>
              <th className="px-4 py-3 text-start">{t("admin.activity.target")}</th>
              <th className="px-4 py-3 text-start">{t("admin.activity.summary")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted">
                  {t("admin.activity.empty")}
                </td>
              </tr>
            ) : (
              data.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                    {formatI18nDateTime(item.createdAt, uiLocale)}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-ink">
                    <bdi dir="ltr">{item.actorEmail}</bdi>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-canvas px-2 py-0.5 text-xs font-mono text-ink">
                      {item.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{t(`admin.activity.entity.${item.entityType}`)}</td>
                  <td className="px-4 py-3 text-sm text-ink">{item.summary}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          {t("admin.activity.pageOf", { page: data.page, totalPages: data.totalPages })}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading || data.page <= 1}
            onClick={() => fetchPage(data.page - 1)}
          >
            {t("admin.activity.prev")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={loading || data.page >= data.totalPages}
            onClick={() => fetchPage(data.page + 1)}
          >
            {t("admin.activity.next")}
          </Button>
        </div>
      </div>
    </div>
  );
}
