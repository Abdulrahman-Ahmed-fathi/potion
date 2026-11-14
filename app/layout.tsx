import { Cormorant_Garamond, Jost } from "next/font/google";
import dynamic from "next/dynamic";
import "./globals.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import type { Metadata } from "next";
import { getStoreName } from "@/lib/site-settings";

const SmoothScrollProvider = dynamic(
  () => import("@/components/providers/SmoothScrollProvider").then((m) => m.SmoothScrollProvider),
  { ssr: false }
);

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const jost = Jost({
  subsets: ["latin"],
  variable: "--font-jost",
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  // Store name comes from admin Settings (falls back to the POTION brand name).
  const name = await getStoreName();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    applicationName: name,
    // Pages only provide their own part ("Wishlist"); the brand is appended here.
    title: { default: name, template: `%s | ${name}` },
    openGraph: { siteName: name },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jost.variable}`}>
      <body>
        <SmoothScrollProvider>
          {children}
          <ToastProvider />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}