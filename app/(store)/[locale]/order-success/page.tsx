import { Suspense } from "react";
import type { Metadata } from "next";
import { getSiteSettingsCached } from "@/lib/site-settings";
import OrderSuccessClient from "./OrderSuccessClient";

export const metadata: Metadata = {
  title: "Order Received - POTION",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OrderSuccessPage() {
  // The store's WhatsApp number lives in Settings (single source of truth).
  let whatsapp = "";
  try {
    whatsapp = (await getSiteSettingsCached()).whatsapp ?? "";
  } catch {
    // Settings unavailable: the page still works, just without the WhatsApp link.
  }

  return (
    <Suspense fallback={<div className="py-24 text-center">Loading...</div>}>
      <OrderSuccessClient whatsapp={whatsapp} />
    </Suspense>
  );
}
