export function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

export function absoluteUrl(path: string) {
  const base = getSiteUrl().replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  // encodeURI: slugs may contain Arabic letters; URLs in metadata/sitemap must be encoded.
  return `${base}${encodeURI(normalized)}`;
}
