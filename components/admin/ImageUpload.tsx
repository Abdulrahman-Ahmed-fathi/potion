"use client";

import { useRef, useState } from "react";
import { SafeImage } from "@/components/store/SafeImage";
import toast from "react-hot-toast";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { readJson, apiErrorMessage } from "@/lib/api-client";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import {
  MAX_UPLOAD_LABEL,
  UPLOAD_ACCEPT,
  validateUploadFile,
} from "@/lib/upload-limits";

interface ImageUploadProps {
  label: string;
  value: string;
  onChange: (path: string) => void;
  onUploadSuccess?: (info: { path: string; width?: number; height?: number }) => void;
  required?: boolean;
  aspectClass?: string;
  imageClassName?: string;
  helperText?: string;
  accept?: string;
}

export function ImageUpload({
  label,
  value,
  onChange,
  onUploadSuccess,
  required,
  aspectClass = "aspect-[3/4] w-32",
  imageClassName = "object-cover",
  helperText,
  accept = UPLOAD_ACCEPT,
}: ImageUploadProps) {
  const { t } = useAdminLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (file: File) => {
    const invalid = validateUploadFile(file);
    if (invalid) {
      toast.error(invalid.code === "empty"
        ? t("admin.toasts.uploadEmpty")
        : t("admin.toasts.uploadTooLarge", { size: invalid.size ?? "0", maximum: MAX_UPLOAD_LABEL }));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    // Also read client-side dimensions as fallback
    let clientWidth: number | undefined;
    let clientHeight: number | undefined;
    try {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      await new Promise<void>((resolve) => {
        img.onload = () => {
          clientWidth = img.naturalWidth;
          clientHeight = img.naturalHeight;
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        img.src = url;
      });
    } catch {
      // ignore
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: formData });
      const data = await readJson<{ path?: string; width?: number; height?: number; error?: string }>(res);
      if (!res.ok || !data.path) {
        toast.error(
          res.status === 413
            ? t("admin.toasts.uploadLimitExceeded", { maximum: MAX_UPLOAD_LABEL })
            : apiErrorMessage(data, t("admin.toasts.imageUploadFailed"))
        );
        return;
      }
      onChange(data.path);
      onUploadSuccess?.({
        path: data.path,
        width: data.width || clientWidth,
        height: data.height || clientHeight,
      });
      toast.success(t("admin.toasts.imageUploaded"));
    } catch {
      toast.error(t("admin.toasts.imageUploadFailed"));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && " *"}
      </Label>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file);
        }}
      />
      {helperText && <p className="text-xs text-stone-500">{helperText}</p>}
      {value ? (
        <div className="flex items-start gap-4">
          <div className={`relative overflow-hidden rounded-lg bg-stone-100 ${aspectClass}`}>
            <SafeImage src={value} alt={t("admin.ui.previewAlt")} fill className={imageClassName} sizes="200px" />
          </div>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange("")}
            >
              <X className="me-1 h-4 w-4" /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 px-6 py-10 transition-colors hover:border-stone-300 hover:bg-stone-100"
        >
          <Upload className="h-8 w-8 text-stone-400" />
          <span className="text-sm text-stone-600">
            {uploading ? "Uploading..." : "Click to upload image"}
          </span>
          <span className="text-xs text-stone-400">JPEG, PNG, WebP, GIF — max {MAX_UPLOAD_LABEL}</span>
        </button>
      )}
    </div>
  );
}
