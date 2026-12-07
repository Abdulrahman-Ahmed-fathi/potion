"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DeliverySlipPrintButton() {
  return (
    <Button
      type="button"
      onClick={() => window.print()}
      className="print:hidden rounded-xl bg-primary text-white hover:bg-primary-hover"
    >
      <Printer className="h-4 w-4 me-2" />
      Print A5 Delivery Sheet
    </Button>
  );
}
