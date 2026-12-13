export function getSiteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "[POTION] NEXT_PUBLIC_SITE_URL is required in production but is not set."
      );
    }
    return "http://localhost:3000";
  }
  return url;
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl().replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // encodeURI: slugs may contain Arabic letters; URLs in metadata/sitemap must be encoded.
  return `${base}${encodeURI(normalized)}`;
}
