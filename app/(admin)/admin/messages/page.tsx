import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { MessagesClient } from "@/components/admin/messages/MessagesClient";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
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
    createdAt: m.createdAt.toISOString(),
  }));

  return <MessagesClient initialMessages={formatted} />;
}
