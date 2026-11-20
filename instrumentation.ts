import { BRAND_NAME } from "@/lib/brand";

export function register() {
  const required = [
    "DATABASE_URL",
    "NEXTAUTH_SECRET",
    "NEXTAUTH_URL",
    "NEXT_PUBLIC_SITE_URL",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ];

  const missing = required.filter((key) => {
    if (key === "NEXTAUTH_SECRET") {
      return !process.env.NEXTAUTH_SECRET && !process.env.AUTH_SECRET;
    }
    return !process.env[key];
  });

  if (process.env.NODE_ENV === "production" && missing.length > 0) {
    throw new Error(
      `[${BRAND_NAME}] Production startup aborted. Missing required environment variables: ${missing.join(", ")}`
    );
  }

  if (missing.length > 0) {
    console.warn(
      `[${BRAND_NAME}] Missing environment variables: ${missing.join(", ")}`
    );
  }

  const optional = [
    "DIRECT_URL",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "ADMIN_EMAIL",
  ];
  const missingOptional = optional.filter((key) => !process.env[key]);
  if (missingOptional.length > 0) {
    console.warn(
      `[${BRAND_NAME}] Optional env vars not set (emails will log to console): ${missingOptional.join(", ")}`
    );
  }
}
