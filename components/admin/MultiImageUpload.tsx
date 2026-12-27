"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import toast from "react-hot-toast";
import { Upload, X, Star } from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";
import { readJson, apiErrorMessage } from "@/lib/api-client";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import {
  MAX_UPLOAD_LABEL,
  UPLOAD_ACCEPT,
  validateUploadFile,
} from "@/lib/upload-limits";

interface MultiImageUploadProps {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
}

export function MultiImageUpload({
  images,
  onChange,
  maxImages = 8,
}: MultiImageUploadProps) {
  const { t } = useAdminLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > maxImages) {
      toast.error(t("admin.toasts.uploadMaxImages", { count: maxImages }));
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    for (const file of files) {
      const invalid = validateUploadFile(file);
      if (invalid) {
        toast.error(invalid.code === "empty"
          ? t("admin.toasts.uploadEmpty")
          : t("admin.toasts.uploadTooLarge", { size: invalid.size ?? "0", maximum: MAX_UPLOAD_LABEL }));
        continue;
      }

      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/uploads", { method: "POST", body: formData });
        const data = await readJson<{ path?: string; error?: string }>(res);
        if (!res.ok || !data.path) {
          toast.error(data.error || apiErrorMessage(res.status, t("admin.toasts.uploadFailed")));
          continue;
        }
        uploadedUrls.push(data.path);
      } catch (err: unknown) {
        toast.error((err as Error).message || t("admin.toasts.uploadFailed"));
      }
    }

    if (uploadedUrls.length > 0) {
      onChange([...images, ...uploadedUrls]);
      toast.success(t("admin.toasts.uploadCount", { count: uploadedUrls.length }));
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  const moveImage = (index: number, direction: "left" | "right") => {
    const target = direction === "left" ? index - 1 : index + 1;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {images.map((url, idx) => {
          const isCover = idx === 0;
          return (
            <div
              key={idx}
              className={`relative aspect-[3/4] rounded-xl overflow-hidden border bg-canvas/20 group transition-all ${
                isCover ? "border-line ring-2 ring-gold/40 shadow-luxury-sm" : "border-line"
              }`}
            >
              <Image src={url} alt={`Photo ${idx + 1}`} fill className="object-cover" />

              {/* Cover badge */}
              {isCover && (
                <span className="absolute top-2 start-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-primary text-primary shadow-sm text-caption">
                  <Star className="h-3 w-3 fill-brown" /> Cover Photo
                </span>
              )}

              {/* Overlay controls */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="h-7 w-7 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 shadow-sm"
                    title={t("admin.ui.removeImageTitle")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, "left")}
                    disabled={idx === 0}
                    className="h-7 w-7 rounded-full bg-white/90 text-black flex items-center justify-center hover:bg-white disabled:opacity-30 shadow-sm"
                    title={t("admin.ui.moveLeftTitle")}
                  >
                    <DirectionalArrow variant="prev" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, "right")}
                    disabled={idx === images.length - 1}
                    className="h-7 w-7 rounded-full bg-white/90 text-black flex items-center justify-center hover:bg-white disabled:opacity-30 shadow-sm"
                    title={t("admin.ui.moveRightTitle")}
                  >
                    <DirectionalArrow variant="next" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {images.length < maxImages && (
          <label className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-white hover:bg-canvas/20 cursor-pointer text-black/60 hover:text-black transition-colors p-4 text-center">
            <Upload className="h-6 w-6 text-primary" />
            <span className="text-xs font-semibold">
              {uploading ? t("admin.ui.uploading") : t("admin.ui.addImages")}
            </span>
            <span className="text-black/40 text-caption">{t("admin.ui.upToLimit", { limit: MAX_UPLOAD_LABEL })}</span>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={UPLOAD_ACCEPT}
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
}
