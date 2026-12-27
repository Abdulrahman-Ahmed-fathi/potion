"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { formatI18nDateTime } from "@/lib/i18n/format";
import type { AppLocale } from "@/i18n/routing";

interface ProfileClientProps {
  initialUser: {
    id: string;
    email: string;
    role: "OWNER" | "STAFF";
    locale: AppLocale;
    mustChangePassword: boolean;
    lastLoginAt: string | null;
  };
  uiLocale: AppLocale;
}

export function ProfileClient({ initialUser, uiLocale }: ProfileClientProps) {
  const t = getAdminTranslator(uiLocale);
  const router = useRouter();
  const { update } = useSession();

  const [locale, setLocale] = useState<AppLocale>(initialUser.locale);
  const [savingLocale, setSavingLocale] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [mustChange, setMustChange] = useState(initialUser.mustChangePassword);

  async function handleSaveLocale() {
    setSavingLocale(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "locale", locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t("common.errorGeneric"));
        return;
      }
      await update({ locale });
      toast.success(t("admin.profile.languageSaved"));
      router.refresh();
    } finally {
      setSavingLocale(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 10) {
      toast.error(t("admin.profile.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("admin.profile.passwordMismatch"));
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t("common.errorGeneric"));
        return;
      }

      // Issue a fresh JWT for this session so this browser stays signed in
      // while all other sessions (with older tokenVersion) are rejected.
      await update({
        tokenVersion: data.tokenVersion,
        mustChangePassword: false,
      });

      setMustChange(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(t("admin.profile.passwordChanged"));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("admin.profile.title")}</h1>
        <p className="text-sm text-muted">{t("admin.profile.subtitle")}</p>
      </div>

      {mustChange && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-900">
          {t("admin.profile.mustChangeBanner")}
        </div>
      )}

      <div className="rounded-2xl border border-line bg-surface p-6 space-y-3">
        <h2 className="text-base font-semibold text-ink">{t("admin.profile.accountInfo")}</h2>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted">{t("admin.profile.email")}</p>
            <p className="font-medium text-ink">
              <bdi dir="ltr">{initialUser.email}</bdi>
            </p>
          </div>
          <div>
            <p className="text-xs text-muted">{t("admin.profile.role")}</p>
            <p className="font-medium text-ink">
              {initialUser.role === "OWNER" ? t("admin.users.owner") : t("admin.users.staff")}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted">{t("admin.profile.lastLogin")}</p>
            <p className="font-medium text-ink">
              {initialUser.lastLoginAt
                ? formatI18nDateTime(initialUser.lastLoginAt, uiLocale)
                : t("admin.profile.never")}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink">{t("admin.profile.languageTitle")}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={t("admin.profile.languageTitle")}
            value={locale}
            onChange={(e) => setLocale(e.target.value as AppLocale)}
            className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
          >
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
          <Button onClick={handleSaveLocale} disabled={savingLocale}>
            {t("admin.profile.saveLanguage")}
          </Button>
        </div>
      </div>

      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-line bg-surface p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-ink">{t("admin.profile.passwordTitle")}</h2>
        <div className="space-y-2">
          <Label htmlFor="current-password">{t("admin.profile.currentPassword")}</Label>
          <Input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-password">{t("admin.profile.newPassword")}</Label>
          <Input
            id="new-password"
            type="password"
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-password">{t("admin.profile.confirmPassword")}</Label>
          <Input
            id="confirm-password"
            type="password"
            minLength={10}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" disabled={savingPassword}>
          {t("admin.profile.changePassword")}
        </Button>
      </form>
    </div>
  );
}
