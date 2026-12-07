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
import { logActivity } from "@/lib/activity-log";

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

        const normalizedEmail = parsed.data.email.trim().toLowerCase();
        const user = await prisma.adminUser.findFirst({
          where: { email: { equals: normalizedEmail, mode: "insensitive" } },
        });

        if (!user || !user.isActive) return fail();

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.password
        );
        if (!valid) return fail();

        if (limitKey) await resetDbRateLimit(limitKey);

        await prisma.adminUser
          .update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
          })
          .catch(() => {});

        await logActivity({
          actorId: user.id,
          actorEmail: user.email,
          action: "LOGIN",
          entityType: "AdminUser",
          entityId: user.id,
          summary: "Signed in to dashboard",
        });

        return {
          id: user.id,
          email: user.email,
          role: user.role,
          locale: user.locale,
          tokenVersion: user.tokenVersion,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
});
