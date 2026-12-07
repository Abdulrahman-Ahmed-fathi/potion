import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";
import { authConfig } from "@/lib/auth.config";
import { getClientIp } from "@/lib/rate-limit";
import {
  isDbRateLimited,
  recordDbHit,
  resetDbRateLimit,
} from "@/lib/rate-limit-db";

// Brute-force protection for admin sign-in. It lives here (not in middleware)
// because only here do we know whether the attempt FAILED: successful logins
// don't count, and a locked-out client gets a specific error code the login
// page can show instead of a generic "invalid password".
const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

class TooManyAttemptsError extends CredentialsSignin {
  code = "too_many_attempts";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        // No proxy header -> can't tell clients apart, so don't throttle (a
        // shared bucket would lock everybody out).
        const ip = request ? getClientIp(request) : null;
        const limitKey = ip ? `login:${ip}` : null;

        if (limitKey && (await isDbRateLimited(limitKey, LOGIN_MAX_FAILURES))) {
          throw new TooManyAttemptsError();
        }
        const fail = async () => {
          if (limitKey) await recordDbHit(limitKey, LOGIN_WINDOW_MS);
          return null;
        };

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return fail();

        const user = await prisma.adminUser.findUnique({
          where: { email: parsed.data.email },
        });

        if (!user) return fail();

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.password
        );
        if (!valid) return fail();

        if (limitKey) await resetDbRateLimit(limitKey);
        return { id: user.id, email: user.email };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
});
