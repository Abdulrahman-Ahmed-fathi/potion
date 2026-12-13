import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import createIntlMiddleware from "next-intl/middleware";
import { authConfig } from "@/lib/auth.config";
import { routing } from "@/i18n/routing";
import { getAdminAuthRedirect, isAdminOrLoginPath } from "@/lib/middleware-helpers";

const intlMiddleware = createIntlMiddleware(routing);
const authMiddleware = NextAuth(authConfig).auth;

export default authMiddleware((req) => {
  const start = performance.now();
  const pathname = req.nextUrl.pathname;
  const { isAdminRoute, isLoginPage } = isAdminOrLoginPath(pathname);

  if (isAdminRoute || isLoginPage) {
    const isLoggedIn = !!req.auth?.user;
    const redirectTarget = getAdminAuthRedirect(pathname, isLoggedIn);
    if (redirectTarget) {
      return NextResponse.redirect(new URL(redirectTarget, req.nextUrl));
    }

    const response = NextResponse.next();
    if (isAdminRoute) {
      const dur = Math.round((performance.now() - start) * 10) / 10;
      response.headers.set("Server-Timing", `auth;dur=${dur}`);
    }
    return response;
  }

  return intlMiddleware(req);
});

export const config = {
  matcher: [
    "/admin/:path*",
    "/login",
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
