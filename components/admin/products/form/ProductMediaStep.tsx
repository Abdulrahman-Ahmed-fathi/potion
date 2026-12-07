"use client";

import { Image as ImageIcon, Info } from "lucide-react";
import { MultiImageUpload } from "@/components/admin/MultiImageUpload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProductMediaStepProps {
  visible: boolean;
  coverImage: string;
  galleryImages: string[];
  imageAlt: string;
  imageAltAr: string;
  productName: string;
  onImagesChange: (urls: string[]) => void;
  onImageAltChange: (val: string) => void;
  onImageAltArChange: (val: string) => void;
}

export function ProductMediaStep({
  visible,
  coverImage,
  galleryImages,
  imageAlt,
  imageAltAr,
  productName,
  onImagesChange,
  onImageAltChange,
  onImageAltArChange,
}: ProductMediaStepProps) {
  return (
    <div
      className={
        visible
          ? "rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-6"
          : "hidden"
      }
    >
      <div className="border-b border-line pb-4">
        <h2 className="text-lg font-bold text-black font-sans flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-primary" />
          Step 2: Product Photography
        </h2>
        <p className="text-xs text-black/60 mt-0.5">
          Upload high-resolution photography. The first image will be used as the primary cover photo.
        </p>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900 flex items-start gap-2">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-700" />
        <div>
          <p className="font-semibold">Recommended image size &amp; aspect ratio</p>
          <p className="text-blue-800/80 mt-0.5">
            1000 × 1250 px (4:5 portrait) or 1000 × 1000 px (1:1 square), WebP / JPG / PNG under 5 MB.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <MultiImageUpload
          images={[coverImage, ...galleryImages].filter(Boolean)}
          onChange={onImagesChange}
          maxImages={8}
        />
        <p className="text-xs text-black/50">
          Tip: The first image is the cover. Use the left/right arrows to reorder.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-line pt-4">
        <div className="space-y-1.5">
          <Label htmlFor="image-alt">Cover Image Alt Text (English)</Label>
          <Input
            id="image-alt"
            value={imageAlt}
            onChange={(e) => onImageAltChange(e.target.value)}
            placeholder={productName ? `Defaults to "${productName}"` : "Defaults to product name"}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="image-alt-ar">Cover Image Alt Text (Arabic)</Label>
          <Input
            id="image-alt-ar"
            dir="rtl"
            value={imageAltAr}
            onChange={(e) => onImageAltArChange(e.target.value)}
            placeholder="النص البديل للصورة بالعربية"
          />
        </div>
      </div>
    </div>
  );
}
