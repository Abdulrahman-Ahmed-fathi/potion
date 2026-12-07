import { NextRequest, NextResponse } from "next/server";
import { contactSchema } from "@/lib/validations";
import { sendContactEmail } from "@/lib/email";
import { revalidateAdminBadges } from "@/lib/revalidate";
import { getClientIp } from "@/lib/rate-limit";
import {
  checkDbRateLimit,
  dbRetryAfterSeconds,
  isDbRateLimited,
  recordDbHit,
} from "@/lib/rate-limit-db";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    // Separate buckets from the order route. Only messages that were actually
    // saved count against the quota; failed attempts have their own, larger cap.
    const WINDOW_MS = 60 * 60 * 1000;
    const ip = getClientIp(request);
    const sentKey = ip ? `contact:${ip}` : null;
    if (
      ip &&
      sentKey &&
      ((await isDbRateLimited(sentKey, 5, { failOpen: true })) ||
        !(await checkDbRateLimit(`contact-attempt:${ip}`, 30, WINDOW_MS, { failOpen: true })))
    ) {
      const retryAfter = await dbRetryAfterSeconds(sentKey);
      return NextResponse.json(
        { error: "Too many messages. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid form data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await prisma.contactMessage.create({
      data: parsed.data,
    });
    revalidateAdminBadges();

    if (sentKey) await recordDbHit(sentKey, WINDOW_MS, { failOpen: true });

    await sendContactEmail(parsed.data);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
