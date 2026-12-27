"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface MoveTargetOption {
  id: string;
  name: string;
}

interface MoveAndDeleteDialogProps {
  open: boolean;
  entityLabel: string;
  sourceName: string;
  productCount: number;
  targets: MoveTargetOption[];
  onClose: () => void;
  onConfirmMoveDelete: (targetId: string) => Promise<void>;
}

export function MoveAndDeleteDialog({
  open,
  entityLabel,
  sourceName,
  productCount,
  targets,
  onClose,
  onConfirmMoveDelete,
}: MoveAndDeleteDialogProps) {
  const { t } = useAdminLocale();
  const [targetId, setTargetId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!targetId) return;
    setSubmitting(true);
    try {
      await onConfirmMoveDelete(targetId);
      setTargetId("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-800">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            {t("admin.ui.moveAndDelete.title", { entity: entityLabel })}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <p className="text-ink/80">
            {t("admin.ui.moveAndDelete.description", {
              source: sourceName,
              count: productCount,
              entityLower: entityLabel.toLowerCase(),
            })}
          </p>
          {targets.length === 0 ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {t("admin.ui.moveAndDelete.noTargets", { entityLower: entityLabel.toLowerCase() })}
            </p>
          ) : (
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder={t("admin.ui.moveAndDelete.selectPlaceholder")} />
              </SelectTrigger>
              <SelectContent className="bg-white">
                {targets.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t("admin.ui.moveAndDelete.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={!targetId || submitting}
              onClick={handleConfirm}
            >
              {submitting ? t("admin.ui.moveAndDelete.submitting") : t("admin.ui.moveAndDelete.confirm")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
