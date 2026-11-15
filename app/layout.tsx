import { Poppins } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import type { Metadata, Viewport } from "next";
import { getStoreName, getStoreFavicon } from "@/lib/site-settings";

const SmoothScrollProvider = dynamic(
  () => import("@/components/providers/SmoothScrollProvider").then((m) => m.SmoothScrollProvider),
  { ssr: false }
);

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#A82D49",
};

export async function generateMetadata(): Promise<Metadata> {
  const [name, favicon] = await Promise.all([getStoreName(), getStoreFavicon()]);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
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
  return (
    <html lang="en" className={poppins.variable}>
      <body className="font-sans bg-canvas text-ink antialiased">
        <SmoothScrollProvider>
          {children}
          <ToastProvider />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
