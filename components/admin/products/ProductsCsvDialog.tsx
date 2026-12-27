"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { apiErrorMessage } from "@/lib/api-client";

interface CsvPreviewRow {
  rowNumber: number;
  productSlug: string;
  variantSize: string;
  productName: string;
  status: "new" | "changed" | "unchanged" | "invalid";
  reason?: string;
  changes?: string[];
}

interface PreviewResponse {
  mode: "preview";
  summary: { new: number; changed: number; unchanged: number; invalid: number };
  rows: CsvPreviewRow[];
}

export function ProductsCsvControls({ isOwner }: { isOwner: boolean }) {
  const { t } = useAdminLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);

  if (!isOwner) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error(t("admin.toasts.csvTooLarge"));
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setPreview(null);
  };

  const handlePreview = async () => {
    if (!csvText.trim()) {
      toast.error(t("admin.toasts.csvSelectFirst"));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "preview", csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(apiErrorMessage(data.error, t("admin.toasts.csvPreviewFailed")));
        return;
      }
      setPreview(data);
    } catch {
      toast.error(t("admin.toasts.csvPreviewFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!csvText.trim()) return;
    setCommitting(true);
    try {
      const res = await fetch("/api/admin/products/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "commit", csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(apiErrorMessage(data.error, t("admin.toasts.csvImportFailed")));
        return;
      }
      toast.success(
        t("admin.toasts.csvImported", {
          products: data.createdProducts ?? 0,
          variants: data.createdVariants ?? 0,
          updated: data.updatedVariants ?? 0,
        })
      );
      setOpen(false);
      setCsvText("");
      setFileName("");
      setPreview(null);
      router.refresh();
    } catch {
      toast.error(t("admin.toasts.csvImportFailed"));
    } finally {
      setCommitting(false);
    }
  };

  const actionableCount = (preview?.summary.new ?? 0) + (preview?.summary.changed ?? 0);

  return (
    <div className="flex items-center gap-2">
      <a
        href="/api/admin/products/export"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 text-xs font-medium text-ink hover:bg-black/5"
      >
        <Download className="h-3.5 w-3.5" />
        Export CSV
      </a>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="gap-1.5">
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Import Products & Variants (CSV)
            </DialogTitle>
            <p className="text-xs text-muted">
              Matches on productSlug + variantSize. Never deletes products. Bundles are skipped. Max 500 rows / 2 MB.
            </p>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="text-xs file:me-3 file:rounded-md file:border file:border-black/15 file:bg-black/5 file:px-3 file:py-1.5 file:text-xs file:font-medium"
              />
              {fileName && <span className="text-xs text-muted">{fileName}</span>}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={!csvText || loading}
                onClick={handlePreview}
              >
                {loading ? t("admin.crud.loading") : t("admin.crud.csvPreview")}
              </Button>
            </div>

            {preview && (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2">
                    <div className="font-bold text-emerald-700">{preview.summary.new}</div>
                    <div className="text-emerald-600">{t("admin.crud.newItem")}</div>
                  </div>
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-2">
                    <div className="font-bold text-blue-700">{preview.summary.changed}</div>
                    <div className="text-blue-600">{t("admin.crud.csvChanged")}</div>
                  </div>
                  <div className="rounded-lg border border-black/10 bg-black/[0.02] p-2">
                    <div className="font-bold text-ink">{preview.summary.unchanged}</div>
                    <div className="text-muted">{t("admin.crud.csvUnchanged")}</div>
                  </div>
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2">
                    <div className="font-bold text-red-700">{preview.summary.invalid}</div>
                    <div className="text-red-600">{t("admin.crud.csvInvalid")}</div>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-lg border border-black/10">
                  <table className="w-full text-xs">
                    <thead className="bg-black/[0.03] text-start">
                      <tr>
                        <th className="p-2 text-start">{t("admin.crud.csvRow")}</th>
                        <th className="p-2 text-start">{t("admin.crud.slugSize")}</th>
                        <th className="p-2 text-start">{t("admin.crud.csvStatus")}</th>
                        <th className="p-2 text-start">{t("admin.crud.csvDetails")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {preview.rows.map((r) => (
                        <tr key={`${r.rowNumber}-${r.productSlug}-${r.variantSize}`}>
                          <td className="p-2 font-mono">{r.rowNumber}</td>
                          <td className="p-2">
                            <span className="font-mono">{r.productSlug}</span>{" "}
                            <span className="text-muted">({r.variantSize})</span>
                          </td>
                          <td className="p-2">
                            {r.status === "invalid" ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                                <AlertCircle className="h-3 w-3" /> {t("admin.crud.csvInvalid")}
                              </span>
                            ) : r.status === "new" ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" /> New
                              </span>
                            ) : r.status === "changed" ? (
                              <span className="font-semibold text-blue-700">{t("admin.crud.csvChanged")}</span>
                            ) : (
                              <span className="text-muted">{t("admin.crud.csvUnchanged")}</span>
                            )}
                          </td>
                          <td className="p-2 text-muted">
                            {r.reason
                              ? apiErrorMessage(r.reason, r.reason)
                              : r.changes?.join(", ") || t("admin.crud.noChanges")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={actionableCount === 0 || committing}
                    onClick={handleCommit}
                  >
                    {committing
                      ? "Importing..."
                      : `Confirm Import (${actionableCount} row${actionableCount === 1 ? "" : "s"})`}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
