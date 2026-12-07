import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { MessagesClient } from "@/components/admin/messages/MessagesClient";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdminPage();
  const messages = await withDbRetry(() =>
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
    })
  );

  const formatted = messages.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    message: m.message,
    isRead: m.isRead,
    status: m.status,
    createdAt: m.createdAt.toISOString(),
  }));

  return <MessagesClient initialMessages={formatted} />;
}
