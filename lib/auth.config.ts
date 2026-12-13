import type { NextAuthConfig } from "next-auth";

const isHttps = process.env.NEXTAUTH_URL?.startsWith("https://") ?? false;

export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt" as const,
    maxAge: 8 * 60 * 60, // 8 hours
  },
  cookies: {
    sessionToken: {
      name: `${isHttps ? "__Secure-" : ""}authjs.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttps,
      },
    },
  },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAdminRoute = nextUrl.pathname.startsWith("/admin");
      const isLoginPage = nextUrl.pathname === "/login";

      if (isAdminRoute && !isLoggedIn) return false;
      if (isLoginPage && isLoggedIn) {
        return Response.redirect(new URL("/admin", nextUrl));
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const u = user as {
          id?: string;
          email?: string | null;
          role?: string;
          locale?: string;
          tokenVersion?: number;
          mustChangePassword?: boolean;
        };
        token.id = u.id;
        token.email = u.email;
        token.role = u.role ?? "OWNER";
        token.locale = u.locale ?? "ar";
        token.tokenVersion = typeof u.tokenVersion === "number" ? u.tokenVersion : 0;
        token.mustChangePassword = !!u.mustChangePassword;
      }
      if (trigger === "update" && session) {
        const s = session as {
          tokenVersion?: number;
          locale?: string;
          mustChangePassword?: boolean;
        };
        if (typeof s.tokenVersion === "number") token.tokenVersion = s.tokenVersion;
        if (typeof s.locale === "string") token.locale = s.locale;
        if (typeof s.mustChangePassword === "boolean") {
          token.mustChangePassword = s.mustChangePassword;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const su = session.user as unknown as Record<string, unknown>;
        su.id = token.id as string;
        su.email = token.email as string;
        su.role = (token.role as string) ?? "OWNER";
        su.locale = (token.locale as string) ?? "ar";
        su.tokenVersion = typeof token.tokenVersion === "number" ? token.tokenVersion : 0;
        su.mustChangePassword = !!token.mustChangePassword;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
