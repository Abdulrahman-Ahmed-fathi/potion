"use client";

import { Toaster } from "react-hot-toast";

export function ToastProvider({ dir = "ltr" }: { dir?: "ltr" | "rtl" }) {
  return (
    <Toaster
      position={dir === "rtl" ? "top-left" : "top-right"}
      toastOptions={{
        style: {
          background: "#FFFFFF",
          color: "#2D2326",
          border: "1px solid #E5C6CE",
          borderRadius: "12px",
          boxShadow: "0 4px 16px rgba(45, 35, 38, 0.08)",
          fontFamily: "var(--font-body), sans-serif",
          fontSize: "14px",
        },
        success: {
          iconTheme: {
            primary: "#A82D49",
            secondary: "#FFFFFF",
          },
        },
        error: {
          iconTheme: {
            primary: "#DC2626",
            secondary: "#FFFFFF",
          },
        },
      }}
    />
  );
}
