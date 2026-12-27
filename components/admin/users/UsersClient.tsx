"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { formatI18nDateTime } from "@/lib/i18n/format";
import type { AppLocale } from "@/i18n/routing";

interface AdminUserRow {
  id: string;
  email: string;
  role: "OWNER" | "STAFF";
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

interface UsersClientProps {
  currentUserId: string;
  initialUsers: AdminUserRow[];
  uiLocale: AppLocale;
}

export function UsersClient({ currentUserId, initialUsers, uiLocale }: UsersClientProps) {
  const t = getAdminTranslator(uiLocale);
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"OWNER" | "STAFF">("STAFF");
  const [creating, setCreating] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setTempPassword(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t("common.errorGeneric"));
        return;
      }
      setUsers((prev) => [...prev, data.user]);
      setTempPassword(data.temporaryPassword);
      setEmail("");
      toast.success(t("admin.users.createdToast"));
    } finally {
      setCreating(false);
    }
  }

  async function handleUpdate(userId: string, patch: { isActive?: boolean; role?: "OWNER" | "STAFF" }) {
    setBusyId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || t("common.errorGeneric"));
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...data } : u)));
      toast.success(t("admin.users.updatedToast"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("admin.users.title")}</h1>
        <p className="text-sm text-muted">{t("admin.users.subtitle")}</p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-line bg-surface p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-ink">{t("admin.users.addUser")}</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="new-user-email">{t("admin.users.email")}</Label>
            <Input
              id="new-user-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("admin.ui.placeholders.staffEmail")}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-user-role">{t("admin.users.role")}</Label>
            <select
              id="new-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "OWNER" | "STAFF")}
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
            >
              <option value="STAFF">{t("admin.users.staff")}</option>
              <option value="OWNER">{t("admin.users.owner")}</option>
            </select>
          </div>
        </div>
        <Button type="submit" disabled={creating}>
          {t("admin.users.create")}
        </Button>

        {tempPassword && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 space-y-1">
            <p className="text-xs font-semibold text-emerald-900">
              {t("admin.users.tempPasswordTitle")}
            </p>
            <p className="font-mono text-sm font-bold text-emerald-950" dir="ltr">
              {tempPassword}
            </p>
            <p className="text-xs text-emerald-800">{t("admin.users.tempPasswordHint")}</p>
          </div>
        )}
      </form>

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead className="border-b border-line bg-canvas/60 text-xs text-muted text-badge">
            <tr>
              <th className="px-4 py-3 text-start">{t("admin.users.email")}</th>
              <th className="px-4 py-3 text-start">{t("admin.users.role")}</th>
              <th className="px-4 py-3 text-start">{t("admin.users.status")}</th>
              <th className="px-4 py-3 text-start">{t("admin.users.lastLogin")}</th>
              <th className="px-4 py-3 text-end">{t("admin.users.actions")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-medium text-ink">
                  <bdi dir="ltr">{u.email}</bdi>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {u.role === "OWNER" ? t("admin.users.owner") : t("admin.users.staff")}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      u.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {u.isActive ? t("admin.users.active") : t("admin.users.disabled")}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-muted">
                  {u.lastLoginAt
                    ? formatI18nDateTime(u.lastLoginAt, uiLocale)
                    : t("admin.profile.never")}
                </td>
                <td className="px-4 py-3 text-end space-x-2"> rtl:space-x-reverse
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === u.id}
                    onClick={() =>
                      handleUpdate(u.id, { role: u.role === "OWNER" ? "STAFF" : "OWNER" })
                    }
                  >
                    {u.role === "OWNER" ? t("admin.users.makeStaff") : t("admin.users.makeOwner")}
                  </Button>
                  {u.id !== currentUserId && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === u.id}
                      onClick={() => handleUpdate(u.id, { isActive: !u.isActive })}
                    >
                      {u.isActive ? t("admin.users.disable") : t("admin.users.enable")}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
