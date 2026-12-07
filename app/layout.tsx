import { Poppins, Cairo } from "next/font/google";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import type { Metadata, Viewport } from "next";
import { getStoreName, getStoreFavicon } from "@/lib/site-settings";
import { getSiteUrl } from "@/lib/site-url";
import {
  DEFAULT_LOCALE,
  getDirection,
  isAppLocale,
  LOCALE_COOKIE_NAME,
  type AppLocale,
} from "@/i18n/routing";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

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

function resolveHtmlLocale(): AppLocale {
  const headerLocale = headers().get("x-next-intl-locale");
  if (isAppLocale(headerLocale)) return headerLocale;

  const cookieStore = cookies();
  const adminLocale = cookieStore.get("ADMIN_LOCALE")?.value;
  if (isAppLocale(adminLocale)) return adminLocale;

  const storeCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  if (isAppLocale(storeCookie)) return storeCookie;

  return DEFAULT_LOCALE;
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = resolveHtmlLocale();
  const dir = getDirection(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${poppins.variable} ${cairo.variable}`}
    >
      <body className="font-sans bg-canvas text-ink antialiased">
        <SmoothScrollProvider>
          {children}
          <ToastProvider />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
