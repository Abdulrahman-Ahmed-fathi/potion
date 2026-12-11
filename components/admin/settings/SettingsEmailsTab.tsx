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
  const { t, locale } = useAdminLocale();
  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-5">
      <div className="border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-sans text-lg font-bold text-ink">
          <Mail className="h-5 w-5 text-primary" />
          {locale === "ar" ? "الطلبات والبريد الإلكتروني" : "Orders & Emails"}
        </h2>
        <p className="text-xs text-muted mt-0.5">
          {locale === "ar" ? "إعداد إشعارات الطلب ورسائل تحديث الحالة وأوراق التوصيل." : "Configure order notifications, customer status emails, and delivery slips."}
        </p>
      </div>

      <div className="space-y-1.5 max-w-md">
        <Label htmlFor="owner-notification-email">{t("admin.settings.ownerNotificationEmail")}</Label>
        <Input
          id="owner-notification-email"
          type="email"
          placeholder="owner@potionstore.com (falls back to ADMIN_EMAIL)"
          value={ownerNotificationEmail}
          onChange={(e) => onChangeOwnerEmail(e.target.value)}
        />
        <p className="text-xs text-muted">
          {locale === "ar" ? "تُرسل تنبيهات الطلبات الجديدة إلى هذا البريد عند تحديده." : "New order alerts are sent to this address when set."}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <Label>{t("admin.crud.sendStatusEmails")}</Label>
          <p className="text-xs text-muted">
            {locale === "ar" ? "إرسال رسالة تلقائيًا عند التأكيد والشحن والتسليم والإلغاء." : "Automatically email customers on Confirmed, Shipped, Delivered, and Cancelled."}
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
            {locale === "ar" ? "إظهار ورقة توصيل قابلة للطباعة بمقاس A5 في صفحة تفاصيل الطلب." : "Show a printable A5 delivery sheet on order detail pages."}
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
