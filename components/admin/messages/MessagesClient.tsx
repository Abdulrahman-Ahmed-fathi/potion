"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Archive, Mail, MessageCircle, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";

export type MessageStatus = "NEW" | "REPLIED" | "ARCHIVED";

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  status: MessageStatus;
  createdAt: string;
}

interface MessagesClientProps {
  initialMessages: ContactMessageItem[];
}

const STATUS_BADGE: Record<MessageStatus, string> = {
  NEW: "bg-amber-500 text-white",
  REPLIED: "bg-emerald-600 text-white",
  ARCHIVED: "bg-gray-500 text-white",
};

export function MessagesClient({ initialMessages }: MessagesClientProps) {
  const { t, locale } = useAdminLocale();
  const router = useRouter();
  const [messages, setMessages] = useState<ContactMessageItem[]>(initialMessages);
  const [statusFilter, setStatusFilter] = useState<"ALL" | MessageStatus>("ALL");
  const [search, setSearch] = useState("");

  const updateStatus = async (id: string, status: MessageStatus) => {
    const res = await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });

    if (res.ok) {
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status, isRead: status !== "NEW" } : m))
      );
      toast.success(t("admin.toasts.messageStatus", { status }));
      router.refresh();
    } else {
      toast.error(t("admin.toasts.messageUpdateFailed"));
    }
  };

  const deleteMessage = async (id: string) => {
    if (!confirm("Delete this message?")) return;

    const res = await fetch("/api/admin/messages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      toast.success(t("admin.toasts.messageDeleted"));
      router.refresh();
    } else {
      toast.error(t("admin.toasts.messageDeleteFailed"));
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "ALL" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-ink">{t("admin.crud.customerMessages")}</h2>
        <p className="mt-1 text-sm text-muted">
          {locale === "ar" ? "الرسائل الواردة من نموذج التواصل." : "Messages submitted from the contact form."}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "NEW", "REPLIED", "ARCHIVED"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                statusFilter === st
                  ? "bg-primary text-white border-primary"
                  : "bg-surface text-ink/75 border-line hover:bg-blush/20"
              }`}
            >
              {st === "ALL" ? (locale === "ar" ? "الكل" : "All") : locale === "ar" ? t("admin.messages." + st.toLowerCase()) : st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={locale === "ar" ? "ابحث بالاسم أو البريد أو الرسالة..." : "Search name, email, message..."}
            className="ps-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-10 text-center text-sm text-muted">
          {locale === "ar" ? "لا توجد رسائل تطابق عوامل التصفية." : "No messages match the current filters."}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((message) => {
            const mailtoHref = `mailto:${encodeURIComponent(
              message.email
            )}?subject=${encodeURIComponent(
              `Re: Your message to POTION`
            )}&body=${encodeURIComponent(
              `Hi ${message.name},\n\nThank you for contacting us regarding:\n"${message.message}"\n\n`
            )}`;
            const waHref = `https://wa.me/?text=${encodeURIComponent(
              `Hi ${message.name}, thank you for contacting POTION regarding: ${message.message.slice(0, 120)}`
            )}`;

            return (
              <article
                key={message.id}
                className="rounded-2xl border border-line bg-surface p-5 shadow-luxury-sm"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-medium text-ink">{message.name}</h3>
                      <Badge className={`${STATUS_BADGE[message.status]} font-medium`}>
                        {message.status}
                      </Badge>
                    </div>
                    <a
                      href={mailtoHref}
                      className="mt-1 block text-sm text-primary underline-offset-4 hover:underline"
                    >
                      {message.email}
                    </a>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(message.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap shrink-0 gap-2">
                    <a
                      href={mailtoHref}
                      onClick={() => {
                        if (message.status === "NEW") updateStatus(message.id, "REPLIED");
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-medium text-ink hover:bg-blush/20"
                    >
                      <Mail className="h-3.5 w-3.5 text-primary" />
                      Reply Email
                    </a>

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (message.status === "NEW") updateStatus(message.id, "REPLIED");
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-green-200 bg-green-50 px-3 text-xs font-medium text-green-700 hover:bg-green-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    {message.status !== "ARCHIVED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 border-line text-xs"
                        onClick={() => updateStatus(message.id, "ARCHIVED")}
                      >
                        <Archive className="me-1.5 h-3.5 w-3.5" />
                        Archive
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 border-line"
                      onClick={() => deleteMessage(message.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
                <p className="mt-5 whitespace-pre-wrap rounded-xl bg-canvas p-4 text-sm leading-6 text-ink">
                  {message.message}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
