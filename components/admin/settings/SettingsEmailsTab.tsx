"use client";

import { Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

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
  return (
    <section className="rounded-2xl border border-line bg-white p-6 shadow-luxury space-y-5">
      <div className="border-b border-line pb-3">
        <h2 className="flex items-center gap-2 font-sans text-lg font-bold text-ink">
          <Mail className="h-5 w-5 text-primary" />
          Orders &amp; Emails
        </h2>
        <p className="text-xs text-muted mt-0.5">
          Configure order notifications, customer status emails, and delivery slips.
        </p>
      </div>

      <div className="space-y-1.5 max-w-md">
        <Label htmlFor="owner-notification-email">Owner Notification Email</Label>
        <Input
          id="owner-notification-email"
          type="email"
          placeholder="owner@potionstore.com (falls back to ADMIN_EMAIL)"
          value={ownerNotificationEmail}
          onChange={(e) => onChangeOwnerEmail(e.target.value)}
        />
        <p className="text-xs text-muted">
          New order alerts are sent to this address when set.
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <Label>Send status emails to customers</Label>
          <p className="text-xs text-muted">
            Automatically email customers on Confirmed, Shipped, Delivered, and Cancelled.
          </p>
        </div>
        <Switch
          checked={sendStatusEmails}
          onCheckedChange={onChangeSendStatusEmails}
        />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
        <div>
          <Label>Enable delivery sheet</Label>
          <p className="text-xs text-muted">
            Show a printable A5 delivery sheet (/admin/orders/[id]/slip) on order detail pages.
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
