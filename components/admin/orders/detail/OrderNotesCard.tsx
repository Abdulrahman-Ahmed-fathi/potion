"use client";

import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

interface OrderNotesCardProps {
  adminNote: string | null;
  noteText: string;
  setNoteText: (v: string) => void;
  savingNote: boolean;
  onAddNote: (e: React.FormEvent) => void;
}

export function OrderNotesCard({
  adminNote,
  noteText,
  setNoteText,
  savingNote,
  onAddNote,
}: OrderNotesCardProps) {
  const { t } = useAdminLocale();
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-luxury-sm space-y-4">
      <h3 className="font-sans text-base font-semibold text-primary flex items-center gap-2">
        <FileText className="h-5 w-5" />
        Internal Admin Notes
      </h3>
      <p className="text-xs text-muted">
        Only visible to admins. Customers never see these notes.
      </p>

      {adminNote && (
        <div className="rounded-xl bg-canvas p-3 border border-line text-xs text-ink whitespace-pre-wrap">
          {adminNote}
        </div>
      )}

      <form onSubmit={onAddNote} className="space-y-2">
        <Textarea
          placeholder={t("admin.ui.placeholders.internalNote")}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          className="text-xs rounded-xl border-line min-h-[70px]"
        />
        <Button
          type="submit"
          size="sm"
          disabled={savingNote || !noteText.trim()}
          className="w-full rounded-xl bg-primary text-white hover:bg-primary-hover text-xs font-semibold"
        >
          {savingNote ? "Saving..." : "Add Admin Note"}
        </Button>
      </form>
    </div>
  );
}
