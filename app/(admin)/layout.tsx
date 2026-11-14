import { AuthProvider } from "@/components/providers/AuthProvider";

// Only the admin area (login + dashboard) uses NextAuth client features.
// Keeping the SessionProvider here means storefront visitors don't make an
// extra /api/auth/session request on every page.
export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
