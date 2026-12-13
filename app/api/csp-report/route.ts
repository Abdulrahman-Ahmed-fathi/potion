import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function sanitizeUrlPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw) return "";
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return raw.split("?")[0].slice(0, 200);
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (ip && !checkRateLimit(`csp-report:${ip}`, 30, 60_000)) {
    return new NextResponse(null, { status: 429 });
  }

  try {
    const body = await request.json();
    const report =
      (body && typeof body === "object" && "csp-report" in body
        ? (body as Record<string, unknown>)["csp-report"]
        : body) as Record<string, unknown> | null;

    if (report && typeof report === "object") {
      console.warn("[CSP Violation]", {
        document: sanitizeUrlPath(report["document-uri"] ?? report["documentURL"]),
        directive: String(
          report["violated-directive"] ?? report["effectiveDirective"] ?? ""
        ).slice(0, 120),
        blocked: sanitizeUrlPath(report["blocked-uri"] ?? report["blockedURL"]),
        disposition: String(report["disposition"] ?? "report").slice(0, 20),
      });
    }
  } catch {
    // Ignore malformed report payloads
  }

  return new NextResponse(null, { status: 204 });
}
