"use client";

import { Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface SettingsEmailsTabProps {
  ownerNotificationEmail: string;
  sendStatusEmails: boolean;
  enableDeliverySheet: boolean;
  onChangeOwnerEmail: (value: string) => void;
  onChangeSendStatusEmails: (checked: boolean) => void;
  onChangeEnableDeliverySheet: (checked: boolean) => void;
}

export function SettingsEmailsTab({
  ownerNotificationEmail,
  sendStatusEmails,
  enableDeliverySheet,
  onChangeOwnerEmail,
  onChangeSendStatusEmails,
  onChangeEnableDeliverySheet,
}: SettingsEmailsTabProps) {
  const { t } = useAdminLocale();
  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-5">
      <div className="border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-sans text-lg font-bold text-ink">
          <Mail className="h-5 w-5 text-primary" />
          {t("admin.settings.emailsTab.title")}
        </h2>
        <p className="text-xs text-muted mt-0.5">
          {t("admin.settings.emailsTab.description")}
        </p>
      </div>

      <div className="space-y-1.5 max-w-md">
        <Label htmlFor="owner-notification-email">{t("admin.settings.ownerNotificationEmail")}</Label>
        <Input
          id="owner-notification-email"
          type="email"
          placeholder={t("admin.ui.placeholders.ownerNotificationEmail")}
          value={ownerNotificationEmail}
          onChange={(e) => onChangeOwnerEmail(e.target.value)}
        />
        <p className="text-xs text-muted">
          {t("admin.settings.emailsTab.alertHint")}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <Label>{t("admin.crud.sendStatusEmails")}</Label>
          <p className="text-xs text-muted">
            {t("admin.settings.emailsTab.autoEmailHint")}
          </p>
        </div>
        <Switch
          checked={sendStatusEmails}
          onCheckedChange={onChangeSendStatusEmails}
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <Label>{t("admin.crud.enableDeliverySheet")}</Label>
          <p className="text-xs text-muted">
            {t("admin.settings.emailsTab.deliverySlipHint")}
          </p>
        </div>
        <Switch
          checked={enableDeliverySheet}
          onCheckedChange={onChangeEnableDeliverySheet}
        />
      </div>
    </section>
  );
}
