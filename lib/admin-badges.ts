import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { withDbRetry } from "@/lib/db-retry";
import { CACHE_TAGS } from "@/lib/revalidate-tags";

export interface AdminBadgesData {
  pendingCount: number;
  unreadMessages: number;
}

async function loadAdminBadges(): Promise<AdminBadgesData> {
  const [pendingCount, unreadMessages] = await withDbRetry(() =>
    Promise.all([
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
    ])
  );
  return { pendingCount, unreadMessages };
}

export const getCachedAdminBadges = unstable_cache(
  loadAdminBadges,
  ["admin-layout-badges"],
  {
    tags: [CACHE_TAGS.adminBadges],
    revalidate: 30, // Cached for 30s as per specification
  }
);
