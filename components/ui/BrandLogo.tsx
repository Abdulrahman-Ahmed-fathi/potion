"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";

export interface BrandLogoProps {
  variant?: "default" | "light" | "footer" | "sidebar";
  size?: "header" | "footer" | "sidebar" | "sm" | "md" | "lg";
  logoUrl?: string | null;
  logoLightUrl?: string | null;
  logoWidth?: number | null;
  logoHeight?: number | null;
  storeName?: string;
  priority?: boolean;
  asLink?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = "default",
  size = "header",
  logoUrl = "/potion-logo.png",
  logoLightUrl = "/potion-logo-light.png",
  logoWidth = 1024,
  logoHeight = 372,
  storeName = BRAND_NAME,
  priority = false,
  asLink = true,
  className = "",
}: BrandLogoProps) {
  const [imageError, setImageError] = useState(false);

  const isDarkBg = variant === "light" || variant === "footer" || variant === "sidebar";
  const hasLightLogo = Boolean(logoLightUrl && logoLightUrl.trim() !== "");
  const hasStandardLogo = Boolean(logoUrl && logoUrl.trim() !== "");

  // Determine source image based on background variant
  const activeSrc = isDarkBg
    ? (hasLightLogo ? logoLightUrl! : (hasStandardLogo ? logoUrl! : null))
    : (hasStandardLogo ? logoUrl! : null);

  // If using standard logo on dark background without dedicated light logo, wrap in surface pill
  const needsSurfaceBadge = isDarkBg && !hasLightLogo && hasStandardLogo;

  // Aspect ratio calculation to avoid layout shift
  const width = logoWidth || 1024;
  const height = logoHeight || 372;

  // Sizing styles
  let sizeClasses = "h-[40px] sm:h-[48px] md:h-[52px] w-auto";
  if (size === "footer") {
    sizeClasses = "h-[44px] md:h-[50px] w-auto";
  } else if (size === "sidebar") {
    sizeClasses = "h-[38px] md:h-[44px] w-auto";
  } else if (size === "sm") {
    sizeClasses = "h-[32px] w-auto";
  } else if (size === "lg") {
    sizeClasses = "h-[56px] md:h-[64px] w-auto";
  }

  const renderWordmark = () => (
    <span
      className={`font-sans font-semibold tracking-wide select-none ${
        size === "sm"
          ? "text-lg"
          : size === "lg"
          ? "text-3xl"
          : "text-2xl sm:text-3xl"
      } ${
        isDarkBg
          ? "text-white"
          : "text-primary"
      }`}
    >
      {storeName || BRAND_NAME}
    </span>
  );

  const content = (
    <div
      className={`inline-flex items-center transition-opacity hover:opacity-95 ${
        needsSurfaceBadge
          ? "bg-surface px-3 py-1.5 rounded-xl border border-line shadow-sm"
          : ""
      } ${className}`}
    >
      {activeSrc && !imageError ? (
        <Image
          src={activeSrc}
          alt={storeName || BRAND_NAME}
          width={width}
          height={height}
          priority={priority}
          sizes="(max-width: 640px) 140px, (max-width: 1024px) 180px, 220px"
          className={`${sizeClasses} object-contain transition-transform`}
          onError={() => setImageError(true)}
        />
      ) : (
        renderWordmark()
      )}
    </div>
  );

  if (asLink) {
    return (
      <Link
        href="/"
        aria-label={`${storeName || BRAND_NAME} Home`}
        className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-4 rounded-lg"
      >
        {content}
      </Link>
    );
  }

  return content;
}
