import "./globals.css";
import type { Metadata, Viewport } from "next";
import { getStoreName, getStoreFavicon } from "@/lib/site-settings";
import { getSiteUrl } from "@/lib/site-url";

export const viewport: Viewport = {
  themeColor: "#A82D49",
};

export async function generateMetadata(): Promise<Metadata> {
  const [name, favicon] = await Promise.all([getStoreName(), getStoreFavicon()]);
  return {
    metadataBase: new URL(getSiteUrl()),
    applicationName: name,
    title: { default: name, template: `%s | ${name}` },
    openGraph: { siteName: name },
    icons: {
      icon: favicon,
      apple: favicon,
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
