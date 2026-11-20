import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

export default NextAuth(authConfig).auth((req) => {
  const start = performance.now();
  const isLoggedIn = !!req.auth?.user;
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");
  const isLoginPage = req.nextUrl.pathname === "/login";

  if (isAdminRoute && !isLoggedIn) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  if (isLoginPage && isLoggedIn) {
    return NextResponse.redirect(new URL("/admin", req.nextUrl));
  }

  const response = NextResponse.next();
  if (isAdminRoute) {
    const dur = Math.round((performance.now() - start) * 10) / 10;
    response.headers.set("Server-Timing", `auth;dur=${dur}`);
  }
  return response;
});

export const config = {
  matcher: ["/admin/:path*", "/login"],
};