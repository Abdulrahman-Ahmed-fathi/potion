"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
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
            Move Products Before Deleting {entityLabel}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <p className="text-ink/80">
            <strong>{sourceName}</strong> still has <strong>{productCount}</strong> product
            {productCount === 1 ? "" : "s"}. Choose another {entityLabel.toLowerCase()} to move them to before deleting:
          </p>
          {targets.length === 0 ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              No other {entityLabel.toLowerCase()} exists. Create another one first before deleting.
            </p>
          ) : (
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder={`Move products to...`} />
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
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={!targetId || submitting}
              onClick={handleConfirm}
            >
              {submitting ? "Moving & Deleting..." : "Move Products & Delete"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
