"use client";

import { useEffect, useState } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { loginSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { getAdminTranslator } from "@/lib/admin-i18n";
import type { AppLocale } from "@/i18n/routing";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [locale, setLocale] = useState<AppLocale>("en");
  const t = getAdminTranslator(locale);
  useEffect(() => setLocale(document.documentElement.lang === "ar" ? "ar" : "en"), []);
  const switchLocale = () => { const next = locale === "ar" ? "en" : "ar"; document.cookie = `ADMIN_LOCALE=${next}; Path=/; Max-Age=31536000; SameSite=Lax`; window.location.reload(); };

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string; password: string }>({
    resolver: zodResolver(loginSchema) as never,
  });

  const onSubmit = async (data: { email: string; password: string }) => {
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (result?.code === "too_many_attempts") {
        toast.error(t("admin.login.tooMany"));
        return;
      }
      if (result?.error) {
        toast.error(t("admin.login.invalid"));
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      toast.error(t("admin.login.network"));
    } finally {
      // Always release the button — also on errors and rate limiting.
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-tr from-blush/40 via-canvas to-blush/60 px-4 py-12 sm:px-6 lg:px-8 overflow-hidden">
      {/* Decorative luxury blur elements */}
      {/* rtl-allow: decorative background glow */}
      <div className="absolute top-1/4 start-1/4 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />
      <div className="absolute bottom-1/4 end-1/4 h-72 w-72 rounded-full bg-blush/40 blur-3xl" />

      <div className="relative w-full max-w-md" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="mb-5 flex justify-end"><button type="button" onClick={switchLocale} className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-primary">{t(locale === "ar" ? "common.languageEnglish" : "common.languageArabic")}</button></div>
        {/* Logo/Header */}
        <div className="mb-8 text-center flex flex-col items-center">
          <BrandLogo size="lg" asLink={false} className="mb-3" />
          <p className="font-sans text-xs uppercase tracking-widest text-muted font-semibold">
            {t("admin.login.title")}
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-line bg-surface/90 p-8 shadow-luxury backdrop-blur-md">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-ink font-medium text-xs uppercase tracking-wider">
                {t("admin.login.email")}
              </Label>
              <div className="relative rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3">
                  <Mail className="h-4.5 w-4.5 text-muted" />
                </div>
                <Input
                  id="email"
                  type="email"
                  placeholder={t("admin.ui.placeholders.adminEmail")}
                  {...register("email")}
                  className="ps-10 pe-4 bg-surface/70 border-line focus-visible:ring-primary focus-visible:border-primary placeholder:text-muted/60"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600 font-medium">{t(`admin.login.${errors.email.type === "required" ? "emailRequired" : "emailInvalid"}`)}</p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-ink font-medium text-xs uppercase tracking-wider">
                  {t("admin.login.password")}
                </Label>
              </div>
              <div className="relative rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3">
                  <Lock className="h-4.5 w-4.5 text-muted" />
                </div>
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  {...register("password")}
                  className="ps-10 pe-10 bg-surface/70 border-line focus-visible:ring-primary focus-visible:border-primary placeholder:text-muted/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 end-0 flex items-center pe-3 text-muted hover:text-ink transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600 font-medium">{t("admin.login.passwordRequired")}</p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="mt-2 w-full h-11 bg-primary hover:bg-primary-hover text-white font-semibold tracking-wide shadow-md transition-all active:scale-[0.98] disabled:opacity-50 rounded-xl"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t("admin.login.authenticating")}
                </>
              ) : (
                t("admin.login.submit")
              )}
            </Button>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-xs text-muted">
            <bdi dir="ltr">&copy; {new Date().getFullYear()} {BRAND_NAME}.</bdi>{" "}
            {t("admin.login.allRightsReserved")}
          </p>
        </div>
      </div>
    </div>
  );
}
